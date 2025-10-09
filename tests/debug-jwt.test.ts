// Debug JWT token generation and verification
process.env.JWT_SECRET = 'test-secret-key';

import { generateToken, verifyToken } from '../api/lib/jwt';
import { UserRole } from '@prisma/client';

const testUser = {
  id: 'test-user-id',
  email: 'test@example.com',
  role: UserRole.USER,
};

describe('JWT Debug Tests', () => {
  it('should generate and verify token correctly', () => {
    console.log('JWT_SECRET:', process.env.JWT_SECRET);
    
    const token = generateToken(testUser);
    console.log('Generated token:', token);
    
    const decoded = verifyToken(token);
    console.log('Decoded token:', decoded);
    
    expect(decoded.userId).toBe(testUser.id);
    expect(decoded.email).toBe(testUser.email);
    expect(decoded.role).toBe(testUser.role);
  });
  
  it('should fail with invalid token', () => {
    expect(() => {
      verifyToken('invalid-token');
    }).toThrow('Invalid token');
  });
});