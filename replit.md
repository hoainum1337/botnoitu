# Discord Bot Nối Từ - Replit Project

## 📋 Tổng quan dự án

**Tên dự án**: Discord Bot Nối Từ v2.1  
**Ngôn ngữ**: JavaScript (Node.js)  
**Framework**: discord.js v14  
**Database**: PostgreSQL (Neon)  
**Mục đích**: Bot Discord để chơi trò chơi nối từ tiếng Việt với bạn bè

## 🎯 Trạng thái hiện tại

✅ **Hoàn thành** - Bot v2.1 với database persistence đã sẵn sàng

### Các tính năng đã triển khai:

#### Game Core (v2.0)
- ✅ Multi-server support (mỗi server có game riêng)
- ✅ Hệ thống thống kê người chơi với streak tracking
- ✅ Bảng xếp hạng trong game (top 5 người chơi)
- ✅ Các lệnh: `!help`, `!noitu`, `!stop`, `!stats`
- ✅ Embed messages đẹp mắt
- ✅ Xử lý lỗi toàn diện
- ✅ Token được quản lý an toàn qua Replit Secrets

#### Database & Persistence (v2.1 - Mới!)
- ✅ PostgreSQL integration với connection pooling
- ✅ Lưu trữ player stats vĩnh viễn (total_turns, max_streak, games_played, total_wins)
- ✅ Lưu trữ game history (guild_id, duration, winner, etc.)
- ✅ Lệnh `!leaderboard` - Bảng xếp hạng toàn cầu top 10
- ✅ Lệnh `!profile [@user]` - Xem hồ sơ cá nhân với stats tích lũy
- ✅ Auto-save stats khi game kết thúc (!stop)
- ✅ Winner tracking và win counter

#### Utilities (v2.1 - Mới!)
- ✅ Lệnh `!ping` - Kiểm tra độ trễ bot
- ✅ Lệnh `!tudien <từ>` - Tra từ điển tiếng Anh (English Dictionary API)

## 📁 Cấu trúc dự án

```
/
├── bot.js              # Code chính của bot (game logic, commands)
├── db.js               # Database functions (PostgreSQL)
├── package.json        # Dependencies (discord.js, pg, axios, dotenv)
├── .gitignore          # Ignore node_modules, .env
├── README.md           # Hướng dẫn sử dụng đầy đủ
└── replit.md           # File này (thông tin project)
```

## 🔧 Kiến trúc & Quyết định kỹ thuật

### Ngày 21/11/2025 - Cải thiện từ v1.0 lên v2.0

**Vấn đề của phiên bản cũ**:
- Chỉ hỗ trợ 1 game toàn cầu (tất cả server dùng chung)
- Không có thống kê người chơi
- Thiếu các lệnh cơ bản (help, stats, stop)
- Xử lý lỗi đơn giản

**Giải pháp đã triển khai**:
1. **Multi-server architecture**: Sử dụng `Map()` để lưu state riêng cho mỗi guild/server
2. **Player statistics**: Track turns, streak, và max streak cho mỗi người chơi
3. **Enhanced commands**: Thêm !help, !stop, !stats với embed messages
4. **Error handling**: Wrap handlers trong try-catch, log errors chi tiết
5. **Text normalization**: Chuẩn hóa input (trim, lowercase, remove extra spaces)

### Dependencies
- **discord.js@^14.14.1**: Discord API wrapper chính thức
- **pg**: PostgreSQL client cho Node.js
- **axios**: HTTP client cho dictionary API
- **dotenv@^16.3.1**: Load environment variables từ .env (cho development)

### Database Schema
**Table: players**
- user_id (PK): Discord user ID
- username: Discord username
- total_turns: Tổng số lượt chơi
- max_streak: Streak cao nhất từng đạt được
- games_played: Tổng số game đã tham gia
- total_wins: Số lần chiến thắng
- created_at, updated_at: Timestamps

**Table: game_history**
- id (PK): Auto-increment
- guild_id: Discord server ID
- total_turns: Tổng lượt trong game
- unique_phrases: Số cụm từ độc nhất
- duration_seconds: Thời gian chơi
- winner_id: User ID của người thắng
- created_at: Timestamp

### Secrets & Environment Variables
- `DISCORD_TOKEN`: Bot token từ Discord Developer Portal
- `DATABASE_URL`: PostgreSQL connection string (Neon)
- `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`: Database credentials

## 🚀 Workflow

**Workflow name**: Discord Bot  
**Command**: `node bot.js`  
**Output type**: console  
**Status**: Running ✅

Bot tự động khởi động khi Repl được mở.

## 📝 Thay đổi gần đây

### 24/11/2025 - v2.1 Release (Database & Utilities)
- ✅ Tích hợp PostgreSQL database với Neon
- ✅ Tạo schema cho players và game_history tables
- ✅ Implement database functions với connection pooling
- ✅ Thêm lệnh !leaderboard (bảng xếp hạng toàn cầu)
- ✅ Thêm lệnh !profile (hồ sơ cá nhân)
- ✅ Thêm lệnh !ping (kiểm tra độ trễ)
- ✅ Thêm lệnh !tudien (từ điển tiếng Anh)
- ✅ Auto-save player stats khi game kết thúc
- ✅ Winner tracking với total_wins counter
- ✅ Performance optimization với Promise.all batch saves
- ✅ Fixed deprecation warning (ready → clientReady)

### 21/11/2025 - v2.0 Release
- Refactor toàn bộ codebase từ v1.0
- Thêm multi-server support với Map-based state management
- Implement player statistics system
- Thêm 3 lệnh mới: !help, !stop, !stats
- Cải thiện UX với Discord embeds
- Enhanced error handling và logging
- Setup Replit Secrets cho DISCORD_TOKEN

## 👤 Sở thích người dùng

- **Ngôn ngữ**: Tiếng Việt
- **Style**: Code rõ ràng, có comment tiếng Việt
- **Bảo mật**: Sử dụng Replit Secrets cho sensitive data
- **Logging**: Emoji + tiếng Việt cho user-friendly messages

## 🔜 Các tính năng có thể mở rộng

Những ý tưởng cho các phiên bản tương lai:
1. Hệ thống điểm và xếp hạng toàn server (persistent)
2. Lưu trữ game history vào database
3. Giới hạn thời gian cho mỗi lượt chơi
4. Tích hợp từ điển API để validate từ hợp lệ
5. Nhiều chế độ chơi (nối vần, nối theo chủ đề)
6. Leaderboard global across all servers
7. Daily/weekly challenges

## 📚 Tài nguyên

- [Discord.js Documentation](https://discord.js.org/)
- [Discord Developer Portal](https://discord.com/developers/applications)
- [Discord.js Guide](https://discordjs.guide/)
