const router = require('express').Router();
const auth = require('../middleware/auth');
const controller = require('../controllers/dashboardController');

router.use(auth);
router.get('/stats', controller.stats);
router.get('/activity', controller.activity);

module.exports = router;
