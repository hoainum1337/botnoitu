# 🎮 Discord Bot Nối Từ

Bot Discord chơi trò nối từ tiếng Việt với nhiều tính năng nâng cao!

## ✨ Tính năng

### Game Features
- ✅ **Chơi đa server**: Mỗi server Discord có game riêng biệt
- 📊 **Thống kê chi tiết**: Theo dõi lượt chơi, streak, và bảng xếp hạng
- 🔥 **Streak system**: Hiển thị chuỗi lượt chơi liên tiếp
- 🎯 **Kiểm tra trùng lặp**: Tự động từ chối cụm từ đã dùng
- 💡 **Gợi ý thông minh**: Phản hồi khi người chơi gõ sai

### Database & Persistence
- 💾 **PostgreSQL Database**: Lưu trữ thống kê vĩnh viễn
- 🏆 **Bảng xếp hạng toàn cầu**: Top 10 người chơi xuất sắc nhất
- 📈 **Hồ sơ cá nhân**: Theo dõi tiến trình của từng người chơi
- 🎮 **Lịch sử game**: Lưu trữ tất cả các trận đấu đã chơi

### Utilities
- 🏓 **Ping command**: Kiểm tra độ trễ và trạng thái bot
- 📖 **Từ điển tích hợp**: Tra nghĩa từ tiếng Anh
- 🛡️ **Xử lý lỗi tốt**: Thông báo lỗi rõ ràng và hệ thống ổn định

## 📖 Hướng dẫn sử dụng

### Các lệnh

#### 🎯 Game Commands
| Lệnh | Mô tả | Ví dụ |
|------|-------|-------|
| `!help` | Hiển thị hướng dẫn đầy đủ | `!help` |
| `!noitu <cụm từ>` | Bắt đầu game mới | `!noitu con mèo` |
| `!stop` | Kết thúc game và lưu thống kê | `!stop` |
| `!stats` | Xem thống kê game đang chơi | `!stats` |

#### 📊 Stats & Leaderboard
| Lệnh | Mô tả | Ví dụ |
|------|-------|-------|
| `!leaderboard` hoặc `!lb` | Xem bảng xếp hạng toàn cầu | `!leaderboard` |
| `!profile [@user]` | Xem hồ sơ cá nhân | `!profile` hoặc `!profile @User` |

#### 🔧 Utilities
| Lệnh | Mô tả | Ví dụ |
|------|-------|-------|
| `!ping` | Kiểm tra độ trễ bot | `!ping` |
| `!tudien <từ>` hoặc `!dict <từ>` | Tra từ điển | `!tudien hello` |

### Cách chơi

1. **Bắt đầu game**: Gõ `!noitu` theo sau bởi cụm từ có ít nhất 2 từ
   ```
   !noitu con mèo
   ```

2. **Nối từ**: Gõ cụm từ mới bắt đầu bằng từ cuối của cụm trước
   ```
   Player 1: !noitu con mèo
   Bot: 👉 Tiếp theo: "MÈO"
   
   Player 2: mèo con
   Bot: ✅ 👉 Tiếp theo: "CON"
   
   Player 3: con voi
   Bot: ✅ 👉 Tiếp theo: "VOI"
   ```

3. **Quy tắc**:
   - Mỗi cụm từ phải có **ít nhất 2 từ**
   - Không được **lặp lại** cụm từ đã dùng
   - Từ đầu tiên phải **khớp chính xác** với từ cuối của cụm trước

4. **Kết thúc**: Gõ `!stop` để xem thống kê và bảng xếp hạng

## 🚀 Cài đặt

### Yêu cầu
- Node.js 18+
- Discord Bot Token

### Các bước cài đặt

1. **Clone project này**

2. **Cài đặt dependencies**:
   ```bash
   npm install
   ```

3. **Thiết lập Discord Bot Token**:
   - Vào [Discord Developer Portal](https://discord.com/developers/applications)
   - Tạo application mới và bot
   - Copy Bot Token
   - Trên Replit: Thêm token vào **Secrets** với key `DISCORD_TOKEN`
   - Hoặc local: Tạo file `.env` và thêm:
     ```
     DISCORD_TOKEN=your_token_here
     ```

4. **Bật Privileged Gateway Intents**:
   - Trong Discord Developer Portal > Bot
   - Bật **Message Content Intent**
   - Save changes

5. **Mời bot vào server**:
   - Vào OAuth2 > URL Generator
   - Chọn scope: `bot`
   - Chọn permissions: `Send Messages`, `Read Messages`, `Add Reactions`
   - Copy URL và mở trong browser để mời bot

6. **Chạy bot**:
   ```bash
   npm start
   ```

## 📊 Thống kê & Leaderboard

Bot tự động theo dõi:
- **Số lượt chơi** của mỗi người
- **Streak hiện tại** và **streak cao nhất**
- **Thời gian chơi** tổng cộng
- **Số cụm từ độc nhất** đã sử dụng

Xem thống kê bất kỳ lúc nào với lệnh `!stats`!

## 🔧 Cấu trúc code

```
discord-noitu-bot/
├── bot.js              # Code chính của bot
├── package.json        # Dependencies
├── .gitignore          # Ignore node_modules và .env
└── README.md           # Tài liệu này
```

## 🛠️ Các cải tiến so với phiên bản cũ

### Phiên bản 2.0
- ✅ Hỗ trợ nhiều server đồng thời (mỗi server có game riêng)
- ✅ Thêm lệnh `!help`, `!stop`, `!stats`
- ✅ Hệ thống thống kê người chơi với streak
- ✅ Bảng xếp hạng top 5 người chơi
- ✅ Embed messages đẹp mắt
- ✅ Xử lý lỗi toàn diện với try-catch
- ✅ Normalize text (loại bỏ khoảng trắng thừa, lowercase)
- ✅ Logging chi tiết cho debugging
- ✅ Sử dụng Replit Secrets để bảo mật token

### Phiên bản 1.0
- Chỉ hỗ trợ 1 game toàn cầu
- Không có thống kê người chơi
- Thiếu lệnh help và stats
- Xử lý lỗi đơn giản

## 📝 Lưu ý

- Bot yêu cầu **Message Content Intent** để đọc nội dung tin nhắn
- Token phải được bảo mật, không share công khai
- Mỗi server có game riêng, không ảnh hưởng lẫn nhau

## 🐛 Báo lỗi

Nếu gặp lỗi, hãy kiểm tra:
1. Bot có quyền **Send Messages** và **Add Reactions** không?
2. **Message Content Intent** đã được bật chưa?
3. Token có chính xác không?

## 📄 License

ISC License - Tự do sử dụng và chỉnh sửa

---

**Chúc bạn chơi vui vẻ! 🎉**
