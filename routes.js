import express from 'express';
const router = express.Router();

import { topupController, spendController, bonusController } from './controllers/walletControllers.js';

router.route("/wallet/transactions").get((req, res) => {
    res.json("Get transaction history - To be implemented");
});
router.post('/wallet/topup', topupController);
router.post('/wallet/bonus', bonusController);
router.post('/wallet/spend', spendController);
export default router;