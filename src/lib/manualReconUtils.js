export function extractIdForPayload(item, sourceType = null) {
  const source = item?.original ?? item;
  if (!source) return null;

  const pick = (...keys) => {
    for (const key of keys) {
      if (source[key] !== undefined && source[key] !== null) {
        return source[key];
      }
    }
    return undefined;
  };

  const coreKeys = [
    "coreid",
    "coreId",
    "CoreId",
    "CoreID",
    "core_id",
    "core_transactionid",
    "coreTransactionId",
    "CoreTransactionId",
    "coretransactionid",
    "transactionid",
  ];

  const bankKeys = [
    "bankid",
    "bankId",
    "BankId",
    "BankID",
    "bank_id",
    "bank_transactionid",
    "bankTransactionId",
    "BankTransactionId",
    "banktransactionid",
    "transactionid",
  ];

  const qrKeys = [
    "qrid",
    "qrId",
    "QrId",
    "QrID",
    "qr_id",
    "qr_transactionid",
    "qrTransactionId",
    "QRTransactionId",
    "qrtransactionid",
    "transactionid",
  ];

  const genericKeys = [
    "id",
    "transaction_id",
    "TransactionID",
    "txn_id",
    "txnId",
    "transactionid",
  ];

  let idCandidate;
  if (sourceType === "core") {
    idCandidate = pick(...coreKeys);
  } else if (sourceType === "bank") {
    idCandidate = pick(...bankKeys);
  } else if (sourceType === "qr") {
    idCandidate = pick(...qrKeys);
  }

  if (idCandidate === undefined) {
    idCandidate = pick(...coreKeys) ?? pick(...bankKeys) ?? pick(...qrKeys);
  }

  if (idCandidate === undefined) {
    idCandidate = pick(...genericKeys);
  }

  if (idCandidate === null || idCandidate === undefined) return null;

  const num = Number(idCandidate);
  if (Number.isFinite(num)) return num;
  return idCandidate;
}
