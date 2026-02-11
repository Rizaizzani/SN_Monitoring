<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Method not allowed',
    ]);
    exit;
}

require_once __DIR__ . '/db.php';

try {
    $rawInput = file_get_contents('php://input');
    $payload = json_decode($rawInput, true);

    if (!is_array($payload)) {
        throw new RuntimeException('Payload JSON tidak valid.');
    }

    $docId = trim((string)($payload['docId'] ?? ''));
    $serialNumber = trim((string)($payload['serialNumber'] ?? ''));
    $skuCode = trim((string)($payload['skuCode'] ?? ''));
    $batchNumber = trim((string)($payload['batchNumber'] ?? ''));
    $traceId = trim((string)($payload['traceId'] ?? ''));
    $inputTimestamp = trim((string)($payload['timestamp'] ?? ''));

    if ($docId === '' || $serialNumber === '' || $skuCode === '' || $batchNumber === '') {
        throw new RuntimeException('Field wajib: docId, serialNumber, skuCode, batchNumber.');
    }

    $pdo = getDbConnection();

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS serial_inputs (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            doc_id VARCHAR(50) NOT NULL,
            serial_number VARCHAR(120) NOT NULL,
            sku_code VARCHAR(120) NOT NULL,
            batch_number VARCHAR(120) NOT NULL,
            trace_id VARCHAR(120) NULL,
            input_timestamp DATETIME NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uq_serial_number (serial_number),
            INDEX idx_doc_id (doc_id),
            INDEX idx_trace_id (trace_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    );

    $timestamp = $inputTimestamp !== '' ? date('Y-m-d H:i:s', strtotime($inputTimestamp)) : date('Y-m-d H:i:s');

    $stmt = $pdo->prepare(
        'INSERT INTO serial_inputs (doc_id, serial_number, sku_code, batch_number, trace_id, input_timestamp)
         VALUES (:doc_id, :serial_number, :sku_code, :batch_number, :trace_id, :input_timestamp)'
    );
    $stmt->execute([
        ':doc_id' => $docId,
        ':serial_number' => $serialNumber,
        ':sku_code' => $skuCode,
        ':batch_number' => $batchNumber,
        ':trace_id' => $traceId !== '' ? $traceId : null,
        ':input_timestamp' => $timestamp,
    ]);

    echo json_encode([
        'success' => true,
        'message' => 'Data SN berhasil disimpan.',
        'id' => (int)$pdo->lastInsertId(),
    ]);
} catch (Throwable $e) {
    $message = $e->getMessage();
    if (stripos($message, 'Duplicate entry') !== false) {
        http_response_code(409);
        echo json_encode([
            'success' => false,
            'message' => 'Serial number sudah ada di database.',
        ]);
        exit;
    }

    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $message,
    ]);
}
