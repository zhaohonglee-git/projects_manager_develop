// Set JWT_SECRET for testing
process.env.JWT_SECRET = 'test-secret-key';

import jwt from 'jsonwebtoken';
import { generateToken, verifyToken } from '../api/lib/jwt';
import { UserRole } from '../src/types';

describe('JWT Secret Debug', () => {
  test('check what JWT_SECRET is being used', () => {
    console.log('process.env.JWT_SECRET:', process.env.JWT_SECRET);
    
    const testUser = {
      id: 'test-user-id',
      email: 'test@example.com',
      role: UserRole.USER
    };
    
    // Generate token with our lib
    const token = generateToken(testUser);
    console.log('Generated token:', token);
    
    // Try to verify with different secrets
    try {
      const decoded1 = jwt.verify(token, 'test-secret-key');
      console.log('Verified with test-secret-key:', decoded1);
    } catch (error) {
      console.log('Failed with test-secret-key:', error.message);
    }
    
    try {
      const decoded2 = jwt.verify(token, 'your-secret-key');
      console.log('Verified with your-secret-key:', decoded2);
    } catch (error) {
      console.log('Failed with your-secret-key:', error.message);
    }
    
    try {
      const decoded3 = verifyToken(token);
      console.log('Verified with our verifyToken:', decoded3);
    } catch (error) {
      console.log('Failed with our verifyToken:', error.message);
    }
  });
});