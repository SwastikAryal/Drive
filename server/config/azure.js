const {
  BlobServiceClient,
  generateBlobSASQueryParameters,
  BlobSASPermissions,
  StorageSharedKeyCredential,
} = require("@azure/storage-blob");

const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME;

const blobServiceClient =
  BlobServiceClient.fromConnectionString(connectionString);

const containerClient =
  blobServiceClient.getContainerClient(containerName);

const accountName = connectionString
  .split(";")
  .find((part) => part.startsWith("AccountName="))
  .split("=")[1];

const accountKey = connectionString
  .split(";")
  .find((part) => part.startsWith("AccountKey="))
  .split("=")[1]
  .replace(/^"|"$/g, "");

// Credential used to generate SAS tokens
const sharedKeyCredential = new StorageSharedKeyCredential(
  accountName,
  accountKey
);

module.exports = {
  blobServiceClient,
  containerClient,
  accountName,
  sharedKeyCredential,
  generateBlobSASQueryParameters,
  BlobSASPermissions,
};