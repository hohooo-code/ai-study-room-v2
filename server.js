/**
 * server.js
 * AI 24H Focus Room Backend
 */
const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");
const path = require('path');
const cors = require('cors');

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const io = new Server(server, { cors: { origin: "*" } });

let users = {};

io.on('connection', (socket) => {
    socket.on('join_room', (data) => {
        const { roomName, name, goal, planTime } = data;
        const room = roomName || "大廳"; 
        socket.join(room);

        // 模擬使用者數據：隨機產生連續天數(Streak)與累積時數，展示成就系統
        const randomStreak = Math.floor(Math.random() * 40); // 0-40天
        
        users[socket.id] = {
            id: socket.id,
            name: name || `學員${socket.id.substr(0,3)}`,
            goal: goal || "專注自習",
            planTime: parseInt(planTime) || 25,
            score: 0,           // 本次專注秒數
            totalScore: Math.floor(Math.random() * 5000) + (randomStreak * 6000), // 模擬歷史累積
            streak: randomStreak, // 連續天數 (決定書桌等級)
            status: 'FOCUSED',
            room: room,
            // 使用 DiceBear Big-Smile 動漫風格頭像
            avatar: `https://api.dicebear.com/9.x/big-smile/svg?seed=${encodeURIComponent(name || socket.id)}&backgroundColor=b6e3f4,c0aede,d1d4f9`,
            entryTime: Date.now()
        };

        // 廣播更新
        io.to(room).emit('update_leaderboard', Object.values(users).filter(u => u.room === room));
    });

    socket.on('report_status', (data) => {
        const user = users[socket.id];
        if (user) {
            user.status = data.status;
            // 只有專注狀態才加分
            if (data.status === 'FOCUSED') {
                user.score += 1;
                user.totalScore += 1; 
            }
            io.to(user.room).emit('update_leaderboard', Object.values(users).filter(u => u.room === user.room));
        }
    });

    socket.on('disconnect', () => {
        const user = users[socket.id];
        if (user) {
            const room = user.room;
            delete users[socket.id];
            io.to(room).emit('update_leaderboard', Object.values(users).filter(u => u.room === room));
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
