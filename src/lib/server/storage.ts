import "server-only";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { storageClient } from "./storage-config";
import { randomUUID } from "node:crypto";
import { avatarType } from "@/lib/domain/avatar";
import { MAX_GALLERY_BYTES } from "@/lib/domain/gallery";

export async function uploadAvatar(userId: string, bytes: Uint8Array) {
  return uploadImage(userId, bytes, "avatars");
}
export async function uploadGalleryImage(userId: string, bytes: Uint8Array) {
  return uploadImage(userId, bytes, "gallery", MAX_GALLERY_BYTES);
}
async function uploadImage(userId: string, bytes: Uint8Array, folder: string, limit?: number) {
  const { bucket, client, maxBytes, endpoint } = storageClient();
  const type = avatarType(bytes,limit ?? maxBytes);
  const key = `${folder}/${userId}/${randomUUID()}.${type.extension}`;
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: bytes, ContentType: type.mime, ...(endpoint?{}:{ServerSideEncryption: "AES256" as const}), CacheControl: "private, max-age=300" }));
  return key;
}
export async function readStoredImage(key: string) {
  const {bucket,client} = storageClient();
  const result = await client.send(new GetObjectCommand({Bucket:bucket,Key:key}));
  if (!result.Body) throw new Error("Immagine non disponibile.");
  return {bytes:await result.Body.transformToByteArray(),contentType:result.ContentType ?? "application/octet-stream"};
}
export async function avatarUrl(key: string) {
  const { bucket, client } = storageClient();
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 300 });
}
export async function deleteAvatar(key: string) {
  const { bucket, client } = storageClient();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
