import { render, screen, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import ChatRoom from '../components/ChatRoom.jsx';
import io from 'socket.io-client';

vi.mock('socket.io-client', () => {
  const mockSocket = {
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  };
  return { default: () => mockSocket };
});

describe('ChatRoom Component', () => {
  const user = { _id: '123', username: 'test', isAdmin: false };

  test('renders chat room', () => {
    render(<ChatRoom user={user} />);
    expect(screen.getByText(/Chat Room - test/)).toBeInTheDocument();
  });

  test('sends message on button click', () => {
    render(<ChatRoom user={user} />);
    const input = screen.getByPlaceholderText('Type a message');
    const button = screen.getByText('Send');

    fireEvent.change(input, { target: { value: 'Hello' } });
    fireEvent.click(button);

    expect(io().emit).toHaveBeenCalledWith('newMessage', { userId: '123', text: 'Hello' });
  });
});