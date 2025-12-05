import { useEffect, useState } from 'react';
import io from 'socket.io-client';

let socket = null;

const getSocket = () => {
  if (!socket) {
    socket = io('http://localhost:3000', {
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
};

export const useSocket = () => {
  const [socketInstance, setSocketInstance] = useState(null);

  useEffect(() => {
    const sock = getSocket();
    setSocketInstance(sock);

    sock.on('connect', () => {
      console.log('Socket connected:', sock.id);
    });

    sock.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    return () => {
      // Don't disconnect, keep connection alive
    };
  }, []);

  return socketInstance || getSocket();
};

export const useOrder = (orderId) => {
  const [order, setOrder] = useState(null);
  const socket = getSocket();

  useEffect(() => {
    if (orderId && socket) {
      socket.emit('joinOrder', orderId);
      
      const handleUpdate = (updatedOrder) => {
        if (updatedOrder._id === orderId) {
          setOrder(updatedOrder);
        }
      };

      socket.on('order:updated', handleUpdate);

      return () => {
        socket.off('order:updated', handleUpdate);
      };
    }
  }, [orderId, socket]);

  return order;
};

export const useDealerLiveOrders = () => {
  const [orders, setOrders] = useState([]);
  const socket = getSocket();

  useEffect(() => {
    if (socket) {
      socket.emit('joinDealer');
      
      const handleNewOrder = (newOrder) => {
        setOrders(prev => {
          // Avoid duplicates
          if (prev.find(o => o._id === newOrder._id)) {
            return prev;
          }
          return [newOrder, ...prev];
        });
      };

      socket.on('order:created', handleNewOrder);

      return () => {
        socket.off('order:created', handleNewOrder);
      };
    }
  }, [socket]);

  return orders;
};
