const apiRepository = require('../repositories/apiRepository');

class ApiController {
  // POST /api/auth/login
  static async create(req, res) {
    try {
      ```javascript
      const express = require('express');
      const router = express.Router();
      const bcrypt = require('bcrypt');
      const jwt = require('jsonwebtoken');
      const { body, validationResult } = require('express-validator');
      
      // 로그인 유효성 검사 미들웨어
      const loginValidation = [
        body('userId')
          .trim()
          .notEmpty()
          .withMessage('사용자 ID를 입력해주세요')
          .isLength({ min: 4 })
          .withMessage('사용자 ID는 최소 4자 이상이어야 합니다'),
        body('password')
          .trim()
          .notEmpty()
          .withMessage('비밀번호를 입력해주세요')
          .isLength({ min: 6 })
          .withMessage('비밀번호는 최소 6자 이상이어야 합니다')
      ];
      
      router.post('/login', loginValidation, async (req, res) => {
        try {
          // 유효성 검사 결과 확인
          const errors = validationResult(req);
          if (!errors.isEmpty()) {
            return res.status(400).json({ 
              success: false,
              errors: errors.array()
            });
          }
      
          const { userId, password } = req.body;
      
          // DB에서 사용자 조회 (예시)
          const user = await User.findOne({ userId });
          
          if (!user) {
            return res.status(401).json({
              success: false,
              message: '존재하지 않는 사용자입니다'
            });
          }
      
          // 비밀번호 검증
          const isValidPassword = await bcrypt.compare(password, user.password);
          
          if (!isValidPassword) {
            return res.status(401).json({
              success: false,
              message: '비밀번호가 일치하지 않습니다'
            });
          }
      
          // JWT 토큰 생성
          const token = jwt.sign(
            { 
              userId: user.userId,
              id: user._id 
            },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
          );
      
          // 로그인 성공 응답
          res.status(200).json({
            success: true,
            message: '로그인에 성공했습니다',
            token,
            user: {
              id: user._id,
              userId: user.userId,
              name: user.name
            }
          });
      
        } catch (error) {
          console.error('Login error:', error);
          res.status(500).json({
            success: false,
            message: '서버 오류가 발생했습니다'
          });
        }
      });
      
      module.exports = router;
      ```
    } catch (error) {
      console.error('Api create error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

module.exports = ApiController;
