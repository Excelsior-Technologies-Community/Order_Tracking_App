let io;

const initSocket = (server) => {
  io = require('socket.io')(server, {
    cors: {
      origin: "http://localhost:5173",
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('joinUser', (userId) => {
      socket.join(`user_${userId}`);
    });

    socket.on('joinDealer', () => {
      socket.join('dealers');
    });

    socket.on('joinOrder', (orderId) => {
      socket.join(`order_${orderId}`);
    });

    // Live location updates
    socket.on('updateLocation', async (data) => {
      try {
        const { orderId, userId, role, latitude, longitude } = data;
        if (orderId && userId && role && latitude && longitude) {
          // Emit to order room for real-time updates (to all clients in the room including sender)
          io.to(`order_${orderId}`).emit('location:updated', {
            orderId,
            userId,
            role,
            latitude,
            longitude,
            timestamp: new Date(),
          });
        }
      } catch (error) {
        console.error('Error handling location update:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });
};

const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user_${userId}`).emit(event, data);
  }
};

const emitToDealers = (event, data) => {
  if (io) {
    io.to('dealers').emit(event, data);
  }
};

const emitToOrder = (orderId, event, data) => {
  if (io) {
    io.to(`order_${orderId}`).emit(event, data);
  }
};

module.exports = { initSocket, emitToUser, emitToDealers, emitToOrder };
