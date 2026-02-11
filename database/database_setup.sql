CREATE DATABASE IF NOT EXISTS sn_monitoring
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sn_monitoring;

CREATE TABLE IF NOT EXISTS serial_inputs (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
