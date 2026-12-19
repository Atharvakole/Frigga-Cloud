const router = require('express').Router();
const auth = require('../middleware/auth');
const controller = require('../controllers/incidentController');

router.use(auth);
router.get('/', controller.list);
router.get('/:id', controller.get);

module.exports = router;
