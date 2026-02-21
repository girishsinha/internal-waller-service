import pool from '../db.js';

export async function executeTransfer({
    fromWalletId,
    toWalletId,
    amount,
    transactionType,
    idempotencyKey
}) {
    if (fromWalletId === toWalletId) {
        throw new Error('Cannot transfer to same wallet');
    }

    if (amount <= 0) {
        throw new Error('Amount must be positive');
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1️⃣ Idempotency check
        const existingTx = await client.query(
            `SELECT * FROM transactions WHERE idempotency_key = $1`,
            [idempotencyKey]
        );

        if (existingTx.rows.length > 0) {
            await client.query('ROLLBACK');
            return existingTx.rows[0];
        }

        // 2️⃣ Lock wallets in sorted order (deadlock safe)
        const walletIds = [fromWalletId, toWalletId].sort((a, b) => a - b);

        await client.query(
            `SELECT id FROM wallets WHERE id = ANY($1) FOR UPDATE`,
            [walletIds]
        );

        // 3️⃣ Defensive balance deduction (BEST PRACTICE)
        const debitResult = await client.query(
            `UPDATE wallets
       SET balance = balance - $1
       WHERE id = $2 AND balance >= $1
       RETURNING id`,
            [amount, fromWalletId]
        );

        if (debitResult.rowCount === 0) {
            throw new Error('Insufficient balance');
        }

        // 4️⃣ Credit receiver
        await client.query(
            `UPDATE wallets
       SET balance = balance + $1
       WHERE id = $2`,
            [amount, toWalletId]
        );

        // 5️⃣ Insert transaction
        const txResult = await client.query(
            `INSERT INTO transactions (type, idempotency_key, status)
       VALUES ($1, $2, 'SUCCESS')
       RETURNING *`,
            [transactionType, idempotencyKey]
        );

        const transaction = txResult.rows[0];

        // 6️⃣ Double-entry ledger
        await client.query(
            `INSERT INTO ledger_entries
        (transaction_id, wallet_id, entry_type, amount)
       VALUES
        ($1, $2, 'DEBIT', $4),
        ($1, $3, 'CREDIT', $4)`,
            [transaction.id, fromWalletId, toWalletId, amount]
        );

        await client.query('COMMIT');

        return transaction;

    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}
