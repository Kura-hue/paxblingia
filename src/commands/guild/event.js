// src/commands/guild/event.js

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

const TYPE_EMOJI   = { Raid: '⚔️', War: '🏹', Meeting: '📋', Training: '🛡️', Tournament: '🏆', Other: '📌' };
const STATUS_EMOJI = { upcoming: '🟡', ongoing: '🟢', completed: '✅', cancelled: '🔴' };
const STATUS_COLOR = { upcoming: 0xF5C518, ongoing: 0x2ecc71, completed: 0x5dade2, cancelled: 0xe74c3c };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('event')
    .setDescription('Manage guild events')

    .addSubcommand(s => s
      .setName('create')
      .setDescription('Schedule a guild event (Officers+)')
      .addStringOption(o => o.setName('title').setDescription('Event title').setRequired(true))
      .addStringOption(o => o.setName('type').setDescription('Event type').setRequired(true)
        .addChoices(
          { name: '⚔️ Raid',       value: 'Raid'       },
          { name: '🏹 War',        value: 'War'        },
          { name: '📋 Meeting',    value: 'Meeting'    },
          { name: '🛡️ Training',   value: 'Training'   },
          { name: '🏆 Tournament', value: 'Tournament' },
          { name: '📌 Other',      value: 'Other'      },
        ))
      .addStringOption(o => o.setName('date').setDescription('Date & time, e.g. "2025-08-15 20:00 UTC"').setRequired(true))
      .addStringOption(o => o.setName('description').setDescription('Details / instructions').setRequired(false)))

    .addSubcommand(s => s
      .setName('list')
      .setDescription('List upcoming and ongoing events'))

    .addSubcommand(s => s
      .setName('view')
      .setDescription('View full details of an event')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true)))

    .addSubcommand(s => s
      .setName('join')
      .setDescription('RSVP to an event')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true)))

    .addSubcommand(s => s
      .setName('leave')
      .setDescription('Remove your RSVP')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true)))

    .addSubcommand(s => s
      .setName('update')
      .setDescription('Update event status (Officers+)')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true))
      .addStringOption(o => o.setName('status').setDescription('New status').setRequired(true)
        .addChoices(
          { name: '🟡 Upcoming',  value: 'upcoming'  },
          { name: '🟢 Ongoing',   value: 'ongoing'   },
          { name: '✅ Completed', value: 'completed' },
          { name: '🔴 Cancelled', value: 'cancelled' },
        )))

    .addSubcommand(s => s
      .setName('delete')
      .setDescription('Delete an event (Officers+)')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true))),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const data = db.load(interaction.guild.id);

    // ── CREATE ────────────────────────────────────────────────
    if (sub === 'create') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;

      const title       = interaction.options.getString('title');
      const type        = interaction.options.getString('type');
      const dateStr     = interaction.options.getString('date');
      const description = interaction.options.getString('description') ?? 'No additional details.';
      const dateObj     = new Date(dateStr);

      if (isNaN(dateObj.getTime()))
        return interaction.reply({ embeds: [embeds.error('Invalid Date', 'Try: `2025-08-15 20:00 UTC`')], ephemeral: true });

      const id = db.uid();
      db.update(interaction.guild.id, d => {
        d.guildEvents.push({ id, title, type, description, date: dateObj.toISOString(), createdBy: interaction.user.id, attendees: [], status: 'upcoming' });
      });

      const ts = Math.floor(dateObj / 1000);
      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setAuthor({ name: 'Pax Blingia  ·  New Event', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
        .setTitle(`${TYPE_EMOJI[type]}  ${title}`)
        .setDescription(`> ${description}`)
        .addFields(
          embeds.DIV,
          { name: '📌  Type',   value: type,                              inline: true },
          { name: '🆔  ID',     value: `\`${id}\``,                       inline: true },
          { name: '📅  Date',   value: `<t:${ts}:F>\n<t:${ts}:R>`,       inline: false },
          { name: '👥  RSVP',   value: `Use \`/event join ${id}\``,       inline: false },
        )
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp();

      // Post to announcement channel
      const annCh = data.settings.announcementChannel
        ? interaction.guild.channels.cache.get(data.settings.announcementChannel)
        : null;
      if (annCh) await annCh.send({ content: '📅 **New Guild Event!**', embeds: [embed] }).catch(() => {});

      return interaction.reply({ embeds: [embeds.success('Event Created', `**${title}** scheduled!  \`ID: ${id}\``)] });
    }

    // ── LIST ──────────────────────────────────────────────────
    if (sub === 'list') {
      let events = data.guildEvents.filter(e => ['upcoming', 'ongoing'].includes(e.status));
      events = [...events].sort((a, b) => new Date(a.date) - new Date(b.date));

      if (!events.length)
        return interaction.reply({ embeds: [embeds.info('No Events', 'No upcoming events. Use `/event create` to schedule one.')] });

      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setAuthor({ name: 'Pax Blingia  ·  Guild Events', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
        .setDescription('Upcoming and ongoing events')
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp();

      for (const ev of events.slice(0, 8)) {
        const ts = Math.floor(new Date(ev.date) / 1000);
        embed.addFields({
          name: `${STATUS_EMOJI[ev.status]}  ${TYPE_EMOJI[ev.type]}  ${ev.title}  [\`${ev.id}\`]`,
          value: `📅 <t:${ts}:F>  ·  <t:${ts}:R>\n👥 ${ev.attendees.length} attending`,
          inline: false,
        });
      }

      return interaction.reply({ embeds: [embed] });
    }

    // ── VIEW ──────────────────────────────────────────────────
    if (sub === 'view') {
      const id = interaction.options.getString('id').toUpperCase();
      const ev = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });

      const ts = Math.floor(new Date(ev.date) / 1000);
      const attendeeList = ev.attendees.length
        ? ev.attendees.map(u => `<@${u}>`).join(', ')
        : '*No attendees yet.*';

      const embed = new EmbedBuilder()
        .setColor(STATUS_COLOR[ev.status])
        .setAuthor({ name: 'Pax Blingia  ·  Event Details', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
        .setTitle(`${TYPE_EMOJI[ev.type]}  ${ev.title}`)
        .setDescription(`> ${ev.description}`)
        .addFields(
          embeds.DIV,
          { name: '📌  Type',     value: ev.type,                                     inline: true },
          { name: '📊  Status',   value: `${STATUS_EMOJI[ev.status]} ${ev.status}`,   inline: true },
          { name: '🆔  ID',       value: `\`${ev.id}\``,                              inline: true },
          { name: '📅  Date',     value: `<t:${ts}:F>\n<t:${ts}:R>`,                 inline: false },
          { name: `👥  Attendees (${ev.attendees.length})`, value: attendeeList.length > 512 ? attendeeList.slice(0, 509) + '...' : attendeeList, inline: false },
        )
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // ── JOIN ──────────────────────────────────────────────────
    if (sub === 'join') {
      const id = interaction.options.getString('id').toUpperCase();
      const ev = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });
      if (['completed','cancelled'].includes(ev.status))
        return interaction.reply({ embeds: [embeds.warn('Event Closed', 'Cannot RSVP to a completed or cancelled event.')], ephemeral: true });
      if (ev.attendees.includes(interaction.user.id))
        return interaction.reply({ embeds: [embeds.warn('Already RSVPed', `You're already attending **${ev.title}**.`)], ephemeral: true });

      db.update(interaction.guild.id, d => { d.guildEvents.find(e => e.id === id).attendees.push(interaction.user.id); });

      const ts = Math.floor(new Date(ev.date) / 1000);
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setColor(0x2ecc71)
          .setTitle(`✅  RSVP Confirmed`)
          .setDescription(`You're attending **${TYPE_EMOJI[ev.type]} ${ev.title}**!\n\n📅 <t:${ts}:F>  ·  <t:${ts}:R>`)
          .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
          .setTimestamp()],
      });
    }

    // ── LEAVE ─────────────────────────────────────────────────
    if (sub === 'leave') {
      const id = interaction.options.getString('id').toUpperCase();
      const ev = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });
      if (!ev.attendees.includes(interaction.user.id))
        return interaction.reply({ embeds: [embeds.warn('Not RSVPed', `You are not attending **${ev.title}**.`)], ephemeral: true });

      db.update(interaction.guild.id, d => {
        const e = d.guildEvents.find(e => e.id === id);
        e.attendees = e.attendees.filter(u => u !== interaction.user.id);
      });
      return interaction.reply({ embeds: [embeds.success('RSVP Removed', `You've left **${ev.title}**.`)] });
    }

    // ── UPDATE ────────────────────────────────────────────────
    if (sub === 'update') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const id     = interaction.options.getString('id').toUpperCase();
      const status = interaction.options.getString('status');
      const ev     = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });
      db.update(interaction.guild.id, d => { d.guildEvents.find(e => e.id === id).status = status; });
      return interaction.reply({
        embeds: [embeds.success('Event Updated', `**${ev.title}** → ${STATUS_EMOJI[status]} **${status}**`)],
      });
    }

    // ── DELETE ────────────────────────────────────────────────
    if (sub === 'delete') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const id = interaction.options.getString('id').toUpperCase();
      const ev = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });
      db.update(interaction.guild.id, d => { d.guildEvents = d.guildEvents.filter(e => e.id !== id); });
      return interaction.reply({ embeds: [embeds.success('Deleted', `**${ev.title}** (\`${id}\`) deleted.`)] });
    }
  },
};
