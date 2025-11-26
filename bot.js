require('dotenv').config();
const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const axios = require('axios');
const dictionary = require('@vntk/dictionary');
const { initDatabase, savePlayerStats, saveGameHistory, getTopPlayers, getPlayerStats } = require('./db');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const games = new Map();
const wordValidationCache = new Map();
const customWords = new Set();

function isValidVietnameseWord(word) {
    if (customWords.has(word)) {
        return true;
    }
    
    if (wordValidationCache.has(word)) {
        return wordValidationCache.get(word);
    }
    
    try {
        const result = dictionary.lookup(word);
        const isValid = result && Array.isArray(result) && result.length > 0;
        wordValidationCache.set(word, isValid);
        
        if (wordValidationCache.size > 1000) {
            const firstKey = wordValidationCache.keys().next().value;
            wordValidationCache.delete(firstKey);
        }
        
        return isValid;
    } catch (error) {
        wordValidationCache.set(word, false);
        return false;
    }
}

function getGame(guildId) {
    if (!games.has(guildId)) {
        games.set(guildId, {
            active: false,
            currentWord: '',
            usedPhrases: new Set(),
            players: new Map(),
            startTime: null,
            totalTurns: 0
        });
    }
    return games.get(guildId);
}

function normalizeText(text) {
    return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function addPlayerStats(game, userId, username) {
    if (!game.players.has(userId)) {
        game.players.set(userId, {
            username: username,
            turns: 0,
            streak: 0,
            maxStreak: 0,
            lastTurn: null
        });
    }
    const player = game.players.get(userId);
    player.turns++;
    player.streak++;
    player.maxStreak = Math.max(player.maxStreak, player.streak);
    player.lastTurn = Date.now();
    
    game.players.forEach((p, id) => {
        if (id !== userId) {
            p.streak = 0;
        }
    });
}

function formatGameStats(game) {
    const duration = game.startTime ? Math.floor((Date.now() - game.startTime) / 1000) : 0;
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    
    const topPlayers = Array.from(game.players.entries())
        .sort((a, b) => b[1].turns - a[1].turns)
        .slice(0, 5)
        .map(([id, stats], index) => 
            `${index + 1}. **${stats.username}**: ${stats.turns} lượt (Streak: ${stats.maxStreak})`
        )
        .join('\n') || 'Chưa có người chơi';
    
    return {
        duration: `${minutes}:${seconds.toString().padStart(2, '0')}`,
        totalTurns: game.totalTurns,
        uniquePhrases: game.usedPhrases.size,
        topPlayers: topPlayers
    };
}

function getHelpEmbed() {
    return new EmbedBuilder()
        .setColor('#0099ff')
        .setTitle('🎮 Hướng dẫn Bot Nối Từ')
        .setDescription('Chơi trò nối từ cùng bạn bè trong server Discord!')
        .addFields(
            { name: '**🎯 Lệnh Game**', value: '\u200b', inline: false },
            { name: '!noitu <cụm từ>', value: 'Bắt đầu game với cụm từ (ít nhất 2 từ)\nVí dụ: `!noitu con mèo`', inline: false },
            { name: '!stop', value: 'Kết thúc game và xem thống kê', inline: false },
            { name: '!stats', value: 'Xem thống kê game đang chơi', inline: false },
            { name: '**📊 Thống kê**', value: '\u200b', inline: false },
            { name: '!leaderboard', value: 'Xem bảng xếp hạng toàn cầu', inline: true },
            { name: '!profile [@user]', value: 'Xem hồ sơ cá nhân', inline: true },
            { name: '**🔧 Tiện ích**', value: '\u200b', inline: false },
            { name: '!ping', value: 'Kiểm tra độ trễ bot', inline: true },
            { name: '!tudien <từ>', value: 'Tra nghĩa từ tiếng Việt', inline: true },
            { name: '!addword <từ>', value: 'Thêm từ vào từ điển (cho phép dùng trong game)', inline: true },
            { name: '**📖 Cách chơi**', value: 'Gõ cụm từ bắt đầu bằng từ cuối của cụm trước\nVí dụ: con mèo → mèo con → con voi → ...\n\n⚠️ Tất cả các từ phải tồn tại trong từ điển tiếng Việt!', inline: false }
        )
        .setFooter({ text: 'Bot Nối Từ v2.1 - Vietnamese Dictionary' });
}

client.once('clientReady', async () => {
    console.log(`✅ Bot đã online: ${client.user.tag}`);
    console.log(`📊 Đang hoạt động trên ${client.guilds.cache.size} server(s)`);
    
    try {
        await initDatabase();
        console.log('💾 Database ready');
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
    }

    try {
        await client.application.commands.set([
            {
                name: 'help',
                description: '🎮 Xem hướng dẫn bot nối từ'
            },
            {
                name: 'addword',
                description: '📝 Thêm từ vào từ điển',
                options: [
                    {
                        name: 'word',
                        description: 'Từ cần thêm vào từ điển',
                        type: 3,
                        required: true
                    }
                ]
            }
        ]);
        console.log('✅ Slash commands registered');
    } catch (error) {
        console.error('❌ Error registering slash commands:', error);
    }
    
    client.user.setActivity('/help để xem hướng dẫn', { type: 'PLAYING' });
});

client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;
    
    const content = normalizeText(message.content);
    const game = getGame(message.guild.id);

    try {
        if (content === '!help') {
            return message.reply({ embeds: [getHelpEmbed()] });
        }

        if (content.startsWith('!addword ')) {
            const word = content.slice(9).trim().toLowerCase();
            
            if (!word) {
                return message.reply('⚠️ Vui lòng nhập từ cần thêm. Ví dụ: `!addword xin chào`');
            }

            if (customWords.has(word)) {
                return message.reply(`ℹ️ Từ **"${word}"** đã được thêm rồi!`);
            }

            const isValid = isValidVietnameseWord(word);
            if (!isValid) {
                return message.reply(`⚠️ Từ **"${word}"** không tồn tại trong từ điển!\nChỉ có thể thêm các từ có thật.`);
            }

            customWords.add(word);
            return message.reply(`✅ Đã thêm từ **"${word}"** vào từ điển!\nSố từ custom: ${customWords.size}`);
        }

        if (content === '!ping') {
            const sent = await message.reply('🏓 Pinging...');
            const latency = sent.createdTimestamp - message.createdTimestamp;
            const apiLatency = Math.round(client.ws.ping);
            
            const pingEmbed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('🏓 Pong!')
                .addFields(
                    { name: 'Độ trễ tin nhắn', value: `${latency}ms`, inline: true },
                    { name: 'Độ trễ API', value: `${apiLatency}ms`, inline: true }
                )
                .setFooter({ text: 'Bot đang hoạt động tốt!' });
            
            return sent.edit({ content: null, embeds: [pingEmbed] });
        }

        if (content === '!leaderboard' || content === '!lb') {
            const topPlayers = await getTopPlayers(10);
            
            if (topPlayers.length === 0) {
                return message.reply('⚠️ Chưa có dữ liệu xếp hạng!');
            }

            const leaderboardText = topPlayers
                .map((player, index) => {
                    const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
                    return `${medal} **${player.username}**\n   ├ Tổng lượt: ${player.total_turns}\n   ├ Streak cao nhất: ${player.max_streak}\n   └ Số game: ${player.games_played}`;
                })
                .join('\n\n');

            const lbEmbed = new EmbedBuilder()
                .setColor('#ffd700')
                .setTitle('🏆 Bảng Xếp Hạng Toàn Cầu')
                .setDescription(leaderboardText)
                .setFooter({ text: `Tổng ${topPlayers.length} người chơi` })
                .setTimestamp();

            return message.channel.send({ embeds: [lbEmbed] });
        }

        if (content.startsWith('!profile') || content.startsWith('!rank')) {
            const mention = message.mentions.users.first();
            const targetUser = mention || message.author;
            const stats = await getPlayerStats(targetUser.id);

            if (!stats) {
                return message.reply(`⚠️ ${targetUser.username} chưa chơi game nào!`);
            }

            const profileEmbed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle(`📊 Hồ sơ của ${stats.username}`)
                .setThumbnail(targetUser.displayAvatarURL())
                .addFields(
                    { name: '🎮 Tổng lượt chơi', value: stats.total_turns.toString(), inline: true },
                    { name: '🔥 Streak cao nhất', value: stats.max_streak.toString(), inline: true },
                    { name: '🎯 Số game đã chơi', value: stats.games_played.toString(), inline: true },
                    { name: '🏆 Tổng chiến thắng', value: stats.total_wins.toString(), inline: true }
                )
                .setFooter({ text: `Tham gia từ ${new Date(stats.created_at).toLocaleDateString('vi-VN')}` })
                .setTimestamp();

            return message.channel.send({ embeds: [profileEmbed] });
        }

        if (content.startsWith('!tudien ') || content.startsWith('!dict ')) {
            const word = content.split(' ').slice(1).join(' ').trim();
            
            if (!word) {
                return message.reply('⚠️ Vui lòng nhập từ cần tra. Ví dụ: `!tudien con mèo`');
            }

            const loadingMsg = await message.reply('🔍 Đang tra từ điển...');

            try {
                const response = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, {
                    timeout: 5000
                });

                if (response.data && response.data[0]) {
                    const entry = response.data[0];
                    const meaning = entry.meanings[0];
                    const definition = meaning.definitions[0].definition;
                    const example = meaning.definitions[0].example || 'Không có ví dụ';
                    const phonetic = entry.phonetic || 'N/A';

                    const dictEmbed = new EmbedBuilder()
                        .setColor('#9b59b6')
                        .setTitle(`📖 Từ điển: ${entry.word}`)
                        .addFields(
                            { name: '🔊 Phát âm', value: phonetic, inline: false },
                            { name: '📝 Loại từ', value: meaning.partOfSpeech, inline: true },
                            { name: '💡 Nghĩa', value: definition, inline: false },
                            { name: '📚 Ví dụ', value: example, inline: false }
                        )
                        .setFooter({ text: 'Nguồn: English Dictionary API' });

                    return loadingMsg.edit({ content: null, embeds: [dictEmbed] });
                }
            } catch (error) {
                return loadingMsg.edit(`⚠️ Không tìm thấy từ **"${word}"** trong từ điển.\nLưu ý: Hiện tại bot hỗ trợ từ điển tiếng Anh. Tính năng từ điển tiếng Việt sẽ được cập nhật sau!`);
            }
        }

        if (content.startsWith('!noitu')) {
            const args = content.split(/\s+/);
            if (args.length < 3) {
                return message.reply('⚠️ Vui lòng nhập cụm từ bắt đầu (ít nhất 2 từ). Ví dụ: `!noitu con mèo`\nGõ `!help` để xem hướng dẫn.');
            }
            
            if (game.active) {
                return message.reply('⚠️ Đang có game đang chơi! Gõ `!stop` để kết thúc game hiện tại.');
            }

            game.active = true;
            game.usedPhrases.clear();
            game.players.clear();
            game.startTime = Date.now();
            game.totalTurns = 0;
            
            const initialPhrase = args.slice(1).join(' ');
            game.usedPhrases.add(initialPhrase);
            game.currentWord = args[args.length - 1];
            
            game.totalTurns = 1;
            addPlayerStats(game, message.author.id, message.author.username);

            const startEmbed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('🏁 Trò chơi bắt đầu!')
                .setDescription(`Cụm từ đầu tiên: **"${initialPhrase.toUpperCase()}"**`)
                .addFields(
                    { name: 'Từ tiếp theo', value: `Phải bắt đầu bằng: **"${game.currentWord.toUpperCase()}"**`, inline: false },
                    { name: 'Lưu ý', value: 'Mỗi cụm từ phải có ít nhất 2 từ và không được lặp lại!', inline: false }
                );

            return message.channel.send({ embeds: [startEmbed] });
        }

        if (content === '!stop') {
            if (!game.active) {
                return message.reply('⚠️ Không có game nào đang chơi!');
            }

            game.active = false;
            const stats = formatGameStats(game);
            
            let winnerId = null;
            let maxTurns = 0;
            
            for (const [userId, playerStats] of game.players.entries()) {
                if (playerStats.turns > maxTurns) {
                    maxTurns = playerStats.turns;
                    winnerId = userId;
                }
            }
            
            const savePromises = Array.from(game.players.entries()).map(([userId, playerStats]) => {
                const isWinner = (userId === winnerId && maxTurns > 0);
                return savePlayerStats(userId, playerStats.username, playerStats.turns, playerStats.maxStreak, isWinner);
            });
            
            await Promise.all(savePromises);
            
            const durationSeconds = game.startTime ? Math.floor((Date.now() - game.startTime) / 1000) : 0;
            await saveGameHistory(message.guild.id, game.totalTurns, game.usedPhrases.size, durationSeconds, winnerId);
            
            const statsEmbed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('🛑 Trò chơi kết thúc!')
                .addFields(
                    { name: '⏱️ Thời gian', value: stats.duration, inline: true },
                    { name: '🔢 Tổng lượt', value: stats.totalTurns.toString(), inline: true },
                    { name: '📝 Cụm từ độc nhất', value: stats.uniquePhrases.toString(), inline: true },
                    { name: '🏆 Bảng xếp hạng', value: stats.topPlayers, inline: false }
                )
                .setFooter({ text: '💾 Đã lưu thống kê! Gõ !leaderboard để xem xếp hạng toàn cầu' });

            return message.channel.send({ embeds: [statsEmbed] });
        }

        if (content === '!stats') {
            if (!game.active) {
                return message.reply('⚠️ Không có game nào đang chơi!');
            }

            const stats = formatGameStats(game);
            
            const statsEmbed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle('📊 Thống kê game hiện tại')
                .addFields(
                    { name: '⏱️ Thời gian', value: stats.duration, inline: true },
                    { name: '🔢 Tổng lượt', value: stats.totalTurns.toString(), inline: true },
                    { name: '📝 Cụm từ độc nhất', value: stats.uniquePhrases.toString(), inline: true },
                    { name: '👉 Từ hiện tại', value: `**"${game.currentWord.toUpperCase()}"**`, inline: true },
                    { name: '🏆 Bảng xếp hạng', value: stats.topPlayers, inline: false }
                );

            return message.channel.send({ embeds: [statsEmbed] });
        }

        if (game.active) {
            const args = content.split(/\s+/);
            
            if (args.length < 2) {
                if (args.length === 1 && args[0] === game.currentWord && !content.startsWith('!')) {
                    await message.react('⚠️');
                    return message.reply('💡 Bạn cần gõ cụm từ (ít nhất 2 từ), không chỉ 1 từ!');
                }
                return;
            }

            if (args[0] === game.currentWord) {
                if (game.usedPhrases.has(content)) {
                    await message.react('❌');
                    return message.reply('⚠️ Cụm từ này đã được sử dụng rồi!');
                }

                const invalidWords = [];
                for (const word of args) {
                    const isValid = isValidVietnameseWord(word);
                    if (!isValid) {
                        invalidWords.push(word);
                    }
                }

                if (invalidWords.length > 0) {
                    await message.react('📕');
                    return message.reply(`❌ Từ **"${invalidWords[0]}"** không tồn tại trong từ điển!\nVui lòng sử dụng các từ có nghĩa.`);
                }

                game.usedPhrases.add(content);
                game.currentWord = args[args.length - 1];
                game.totalTurns++;
                
                addPlayerStats(game, message.author.id, message.author.username);
                
                await message.react('✅');
                
                const playerStats = game.players.get(message.author.id);
                const responseText = playerStats.streak > 1 
                    ? `👉 Tiếp theo: **"${game.currentWord.toUpperCase()}"** | 🔥 Streak: ${playerStats.streak}`
                    : `👉 Tiếp theo: **"${game.currentWord.toUpperCase()}"**`;
                
                message.channel.send(responseText);
            } else if (args.length >= 2 && !content.startsWith('!')) {
                await message.react('❓');
            }
        }
    } catch (error) {
        console.error('❌ Lỗi khi xử lý tin nhắn:', error);
        message.reply('⚠️ Đã xảy ra lỗi khi xử lý tin nhắn. Vui lòng thử lại!');
    }
});

client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    try {
        if (interaction.commandName === 'help') {
            return interaction.reply({ embeds: [getHelpEmbed()], ephemeral: true });
        }

        if (interaction.commandName === 'addword') {
            const word = interaction.options.getString('word').toLowerCase();

            if (customWords.has(word)) {
                return interaction.reply({ content: `ℹ️ Từ **"${word}"** đã được thêm rồi!`, ephemeral: true });
            }

            const isValid = isValidVietnameseWord(word);
            if (!isValid) {
                return interaction.reply({ content: `⚠️ Từ **"${word}"** không tồn tại trong từ điển!\nChỉ có thể thêm các từ có thật.`, ephemeral: true });
            }

            customWords.add(word);
            return interaction.reply({ content: `✅ Đã thêm từ **"${word}"** vào từ điển!\nSố từ custom: ${customWords.size}`, ephemeral: true });
        }
    } catch (error) {
        console.error('❌ Slash command error:', error);
        if (interaction.replied) {
            await interaction.followUp({ content: '⚠️ Đã xảy ra lỗi!', ephemeral: true });
        } else {
            await interaction.reply({ content: '⚠️ Đã xảy ra lỗi!', ephemeral: true });
        }
    }
});

client.on('error', (error) => {
    console.error('❌ Lỗi Discord client:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('❌ Unhandled promise rejection:', error);
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
    console.error('❌ DISCORD_TOKEN không tìm thấy! Vui lòng thiết lập trong Secrets hoặc file .env');
    process.exit(1);
}

client.login(token).catch((error) => {
    console.error('❌ Không thể đăng nhập:', error);
    process.exit(1);
});
