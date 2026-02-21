import { th } from "zod/locales";
import { transferSchema } from "../schemas/walletShema.js";
import { topup, bonus, spend } from '../services/walletService.js';

function handleError(res, error) {
    if (error.message === 'Insufficient balance' || error.message === 'Request body cannot be empty') {
        return res.status(400).json({ error: error.message });
    }

    if (
        error.message === 'Invalid asset code' ||
        error.message === 'User wallet not found' ||
        error.message === 'Treasury wallet not found'
    ) {
        return res.status(404).json({ error: error.message });
    }

    return res.status(500).json({ error: 'Internal Server Error' });
}

export async function topupController(req, res) {
    try {
        if (!req.body) {
            throw new Error('Request body cannot be empty');
        }
        const data = transferSchema.parse(req.body);

        const result = await topup(data);

        return res.status(200).json({
            success: true,
            transaction: result
        });

    } catch (error) {
        console.log(error)
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: error.errors });
        }

        return handleError(res, error);
    }
}

export async function bonusController(req, res) {
    try {
        if (!req.body) {
            throw new Error('Request body cannot be empty');
        }
        const data = transferSchema.parse(req.body);

        const result = await bonus(data);

        return res.status(200).json({
            success: true,
            transaction: result
        });

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: error.errors });
        }

        return handleError(res, error);
    }
}
export async function spendController(req, res) {
    try {
        if (!req.body) {
            throw new Error('Request body cannot be empty');
        }
        const data = transferSchema.parse(req.body);

        const result = await spend(data);

        return res.status(200).json({
            success: true,
            transaction: result
        });

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: error.errors });
        }

        return handleError(res, error);
    }
}
