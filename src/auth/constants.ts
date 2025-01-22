export const jwtConstants = {
  secret: process.env.JWT_SECRET,
  expiresIn: process.env.JWT_EXPIRATION_TIME || '1d',
};

console.log('test', jwtConstants.secret);
