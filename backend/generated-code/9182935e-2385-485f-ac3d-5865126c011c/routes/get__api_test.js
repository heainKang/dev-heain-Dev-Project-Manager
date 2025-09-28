```javascript
const express = require('express');
const router = express.Router();

/**
 * @route   GET /api/test
 * @desc    테스트 엔드포인트
 * @access  Public
 */
router.get('/test', async (req, res) => {
  try {
    // 요청 헤더 검증
    if (!req.headers['content-type']) {
      return res.status(400).json({
        success: false,
        message: '올바르지 않은 Content-Type'
      });
    }

    // 비즈니스 로직 처리
    const response = {
      success: true,
      message: '테스트 API 호출 성공',
      data: {
        timestamp: new Date().toISOString()
      }
    };

    // 응답 전송
    return res.status(200).json(response);

  } catch (error) {
    // 에러 로깅
    console.error('테스트 API 에러:', error);
    
    // 에러 응답
    return res.status(500).json({
      success: false,
      message: '서버 내부 오류가 발생했습니다',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
```