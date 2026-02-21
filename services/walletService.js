import pool from '../db.js';
import { executeTransfer } from './transferEngine.js';

async function getAssetTypeId(client, assetCode) {
    const result = await client.query(
        `SELECT id FROM asset_types WHERE code = $1`,
        [assetCode]
    );

    if (result.rowCount === 0) {
        throw new Error('Invalid asset code');
    }

    return result.rows[0].id;
}

async function getUserWallet(client, userId, assetTypeId) {
    const result = await client.query(
        `SELECT id FROM wallets
     WHERE owner_type = 'USER'
     AND owner_id = $1
     AND asset_type_id = $2`,
        [userId, assetTypeId]
    );

    if (result.rowCount === 0) {
        throw new Error('User wallet not found');
    }

    return result.rows[0].id;
}

async function getTreasuryWallet(client, assetTypeId, treasuryName) {
    const result = await client.query(
        `SELECT id FROM wallets
     WHERE owner_type = 'SYSTEM'
     AND system_name = $1
     AND asset_type_id = $2`,
        [treasuryName, assetTypeId]
    );

    if (result.rowCount === 0) {
        throw new Error('Treasury wallet not found');
    }

    return result.rows[0].id;
}

export async function topup({ userId, assetCode, amount, idempotencyKey }) {
    const client = await pool.connect();

    try {
        const assetTypeId = await getAssetTypeId(client, assetCode);

        const treasuryName =
            assetCode === 'GOLD' ? 'GOLD_TREASURY' : 'LOYALTY_POOL';

        const treasuryWalletId = await getTreasuryWallet(
            client,
            assetTypeId,
            treasuryName
        );

        const userWalletId = await getUserWallet(
            client,
            userId,
            assetTypeId
        );

        return await executeTransfer({
            fromWalletId: treasuryWalletId,
            toWalletId: userWalletId,
            amount,
            transactionType: 'TOPUP',
            idempotencyKey
        });

    } finally {
        client.release();
    }
}

export async function bonus({ userId, assetCode, amount, idempotencyKey }) {
    const client = await pool.connect();

    try {
        const assetTypeId = await getAssetTypeId(client, assetCode);

        const treasuryName =
            assetCode === 'GOLD' ? 'GOLD_TREASURY' : 'LOYALTY_POOL';

        const treasuryWalletId = await getTreasuryWallet(
            client,
            assetTypeId,
            treasuryName
        );

        const userWalletId = await getUserWallet(
            client,
            userId,
            assetTypeId
        );

        return await executeTransfer({
            fromWalletId: treasuryWalletId,
            toWalletId: userWalletId,
            amount,
            transactionType: 'BONUS',
            idempotencyKey
        });

    } finally {
        client.release();
    }
}

export async function spend({ userId, assetCode, amount, idempotencyKey }) {
    const client = await pool.connect();

    try {
        const assetTypeId = await getAssetTypeId(client, assetCode);

        const treasuryName =
            assetCode === 'GOLD' ? 'GOLD_TREASURY' : 'LOYALTY_POOL';

        const treasuryWalletId = await getTreasuryWallet(
            client,
            assetTypeId,
            treasuryName
        );

        const userWalletId = await getUserWallet(
            client,
            userId,
            assetTypeId
        );

        return await executeTransfer({
            fromWalletId: userWalletId,
            toWalletId: treasuryWalletId,
            amount,
            transactionType: 'SPEND',
            idempotencyKey
        });

    } finally {
        client.release();
    }
}
