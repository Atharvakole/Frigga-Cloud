const router = require('express').Router();
const auth = require('../middleware/auth');
const controller = require('../controllers/monitorController');

router.use(auth);
router.post('/', controller.create);
router.get('/', controller.list);
router.get('/:id', controller.get);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);
router.post('/:id/check', controller.check);
router.get('/:id/history', controller.history);

module.exports = router;
