const express = require('express');
const router = express.Router();
const apiController = require('../controllers/apiController');

// POST /api/auth/login // http://localhost:3001/api/auth/login 
router.post('/auth/login', apiController.create);

module.exports = router;
