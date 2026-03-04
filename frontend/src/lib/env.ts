export const ENV = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api",
  flowerUrl: process.env.NEXT_PUBLIC_FLOWER_URL ?? "http://localhost:5555",
} as const;
