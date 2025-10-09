// Set JWT_SECRET for testing
process.env.JWT_SECRET = 'test-secret-key';

import { generateToken, verifyToken } from '../api/lib/jwt';
import { UserRole } from '../src/types';

describe('Simple JWT Test', () => {
  const testUser = {
    id: 'test-user-id',
    email: 'test@example.com',
    role: UserRole.USER
  };

  test('should generate and verify token correctly', () => {
    console.log('Generating token for user:', testUser);
    const token = generateToken(testUser);
    console.log('Generated token:', token);
    
    const decoded = verifyToken(token);
    console.log('Decoded token:', decoded);
    
    expect(decoded.userId).toBe(testUser.id);
    expect(decoded.email).toBe(testUser.email);
    expect(decoded.role).toBe(testUser.role);
  });

  test('should fail with invalid token', () => {
    expect(() => {
      verifyToken('invalid-token');
    }).toThrow('Invalid token');
  });
});