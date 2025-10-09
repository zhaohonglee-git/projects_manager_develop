// Set JWT_SECRET for testing
process.env.JWT_SECRET = 'test-secret-key';

import jwt from 'jsonwebtoken';
import { generateToken, verifyToken } from '../api/lib/jwt';
import { UserRole } from '../src/types';

describe('Token Comparison Test', () => {
  const testUser = {
    id: 'test-user-id',
    email: 'test@example.com',
    role: UserRole.USER
  };

  test('compare our JWT lib with manual JWT', () => {
    // Manual token creation
    const manualPayload = {
      userId: testUser.id,
      email: testUser.email,
      role: testUser.role
    };
    const manualToken = jwt.sign(manualPayload, 'test-secret-key', { expiresIn: '24h' });
    console.log('Manual token:', manualToken);
    
    // Our JWT lib token creation
    const ourToken = generateToken(testUser);
    console.log('Our token:', ourToken);
    
    // Verify both tokens
    try {
      const manualDecoded = jwt.verify(manualToken, 'test-secret-key');
      console.log('Manual token decoded:', manualDecoded);
    } catch (error) {
      console.log('Manual token verification failed:', error.message);
    }
    
    try {
      const ourDecoded = verifyToken(ourToken);
      console.log('Our token decoded:', ourDecoded);
    } catch (error) {
      console.log('Our token verification failed:', error.message);
    }
    
    // Try to verify our token with manual method
    try {
      const ourTokenManualVerify = jwt.verify(ourToken, 'test-secret-key');
      console.log('Our token verified manually:', ourTokenManualVerify);
    } catch (error) {
      console.log('Our token manual verification failed:', error.message);
    }
  });
});