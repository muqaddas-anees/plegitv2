# Local File Storage Implementation

## Overview

This document describes the local filesystem-based object storage implementation that replaced the Replit/Google Cloud Storage system. All files are now stored locally on the server's filesystem and served through a unified API endpoint.

## Changes Made

### 1. Replaced Cloud Storage with Local Filesystem
- **Removed**: Google Cloud Storage (`@google-cloud/storage`) dependency
- **Removed**: Replit sidecar endpoint integration
- **Added**: Local filesystem storage using Node.js `fs/promises`
- **Location**: `server/objectStorage.ts`

### 2. Unified File Serving Endpoint
- **Endpoint**: `GET /api/files/*`
- **Purpose**: Single endpoint to serve all files (public and private)
- **Access Control**: 
  - Public files: Accessible to everyone
  - Private files: Require authentication (session-based)

### 3. Updated Upload Endpoints
All upload endpoints now use the local storage system:
- Campaign image upload: `/api/campaigns/upload-image`
- Event image upload: `/api/events/upload-image`
- AI-generated event images
- Receipt uploads: `/api/org/:orgId/donations/upload-receipt`
- Landing page images: `/api/org/:orgId/landing-page/upload-image`
- Organization registration file uploads: `/api/files/upload-url`

## File Pattern and Directory Structure

### Directory Structure

```
storage/                          # Base directory (configurable via LOCAL_STORAGE_DIR)
├── public/                       # Publicly accessible files
│   ├── campaigns/               # Campaign images
│   ├── events/                  # Event images
│   └── landing-pages/           # Landing page images
└── private/                     # Private files (require authentication)
    ├── uploads/                 # General uploads (e.g., registration documents)
    └── receipts/                # Donation receipts
```

### File Path Patterns

#### API Path Format
All files are accessed via the API using this pattern:
```
/api/files/{public|private}/{category}/{filename}
```

**Examples:**
- `/api/files/public/campaigns/campaign-1234567890-image.jpg`
- `/api/files/public/events/event-1234567890-banner.png`
- `/api/files/private/receipts/receipt-1234567890-document.pdf`
- `/api/files/private/uploads/{uuid}`

#### Storage Path Format
Files are stored on disk using this pattern:
```
{STORAGE_DIR}/{public|private}/{category}/{filename}
```

**Examples:**
- `./storage/public/campaigns/campaign-1234567890-image.jpg`
- `./storage/private/receipts/receipt-1234567890-document.pdf`

### Naming Conventions

1. **Campaign Images**: `campaign-{timestamp}-{originalname}`
2. **Event Images**: `event-{timestamp}-{originalname}` or `ai-event-{timestamp}.png`
3. **Receipts**: `receipt-{timestamp}-{originalname}`
4. **Landing Page Images**: `landing-page-{timestamp}-{originalname}`
5. **General Uploads**: `{uuid}` (generated via `randomUUID()`)

## Implementation Details

### Core Class: `ObjectStorageService`

Located in `server/objectStorage.ts`, this class provides all file storage operations.

#### Key Methods

##### `initializeStorage()`
**Purpose**: Creates the directory structure on server startup

**Implementation**:
```typescript
export async function initializeStorage(): Promise<void> {
  await ensureDirectory(getStorageDir());
  await ensureDirectory(getPublicStorageDir());
  await ensureDirectory(getPrivateStorageDir());
  await ensureDirectory(path.join(getPublicStorageDir(), "campaigns"));
  await ensureDirectory(path.join(getPublicStorageDir(), "events"));
  await ensureDirectory(path.join(getPrivateStorageDir(), "uploads"));
  await ensureDirectory(path.join(getPrivateStorageDir(), "receipts"));
}
```

**Called in**: `server/index.ts` during server initialization

##### `saveFile(filePath, buffer, options)`
**Purpose**: Saves a file to local storage

**Parameters**:
- `filePath`: String path (e.g., `"public/campaigns/image.jpg"`)
- `buffer`: Buffer containing file data
- `options`: Optional object with:
  - `contentType`: MIME type (e.g., `"image/png"`)
  - `isPublic`: Boolean indicating if file should be public (defaults based on path)

**Returns**: API path string (e.g., `"/api/files/public/campaigns/image.jpg"`)

**Implementation Flow**:
1. Normalize the path (remove `/api/files/` prefix if present)
2. Determine if file is public or private (from options or path)
3. Remove `public/` or `private/` prefix from path
4. Join with appropriate storage directory
5. Ensure parent directory exists
6. Write file to disk
7. Return API path

**Example Usage**:
```typescript
const fileUrl = await objectStorageService.saveFile(
  "public/campaigns/campaign-123.jpg",
  imageBuffer,
  { contentType: "image/jpeg", isPublic: true }
);
// Returns: "/api/files/public/campaigns/campaign-123.jpg"
```

##### `getObjectEntityFile(objectPath)`
**Purpose**: Converts API path to local filesystem path

**Parameters**:
- `objectPath`: API path (e.g., `"/api/files/public/campaigns/image.jpg"`)

**Returns**: Local filesystem path (e.g., `"./storage/public/campaigns/image.jpg"`)

**Throws**: `ObjectNotFoundError` if file doesn't exist

**Implementation Flow**:
1. Validate path starts with `/api/files/`
2. Extract relative path (remove `/api/files/` prefix)
3. Determine if public or private from path
4. Remove `public/` or `private/` prefix
5. Join with appropriate storage directory
6. Check if file exists
7. Return full filesystem path

##### `downloadObject(filePath, res)`
**Purpose**: Serves a file through Express response

**Parameters**:
- `filePath`: Local filesystem path
- `res`: Express Response object

**Implementation Flow**:
1. Check if file exists
2. Get file stats (size)
3. Determine content type from file extension
4. Set appropriate HTTP headers:
   - `Content-Type`: Based on file extension
   - `Content-Length`: File size
   - `Cache-Control`: Public/private with 1-hour cache
5. Read file into buffer
6. Send file to client

**Content Type Mapping**:
```typescript
{
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".json": "application/json"
}
// Default: "application/octet-stream"
```

##### `canAccessObjectEntity({ userId, filePath, requestedPermission })`
**Purpose**: Checks if a user can access a file

**Parameters**:
- `userId`: Optional user ID from session
- `filePath`: API path to the file
- `requestedPermission`: Optional permission type ("read" | "write" | "delete")

**Returns**: Boolean indicating access permission

**Access Rules**:
- Public files (`/public/`): Always accessible
- Private files (`/private/`): Require authenticated user (userId must be present)
- Default: Requires authentication

##### `normalizeObjectEntityPath(rawPath)`
**Purpose**: Converts various path formats to standard API path

**Input Formats Supported**:
- API path: `/api/files/public/campaigns/image.jpg` → Returns as-is
- Full URL: `https://example.com/api/files/public/campaigns/image.jpg` → Extracts path
- Local filesystem path: `./storage/public/campaigns/image.jpg` → Converts to API path

**Returns**: Standardized API path

##### `getObjectEntityUploadURL()`
**Purpose**: Generates a unique upload path for file uploads

**Returns**: API path like `/api/files/private/uploads/{uuid}`

**Use Case**: Organization registration file uploads

## File Serving Endpoint

### `GET /api/files/*`

**Route Handler**: Located in `server/routes.ts`

**Implementation**:
```typescript
app.get("/api/files/*", async (req, res) => {
  try {
    const filePath = "/api/files/" + (req.params as any)[0];
    const localFilePath = await objectStorageService.getObjectEntityFile(filePath);
    
    // Check access permission
    const userId = (req as any).session?.userId;
    const canAccess = await objectStorageService.canAccessObjectEntity({
      userId,
      filePath,
      requestedPermission: "read",
    });

    if (!canAccess) {
      return res.status(403).json({ error: "Access denied" });
    }

    await objectStorageService.downloadObject(localFilePath, res);
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      return res.status(404).json({ error: "File not found" });
    }
    console.error("Error downloading file:", error);
    res.status(500).json({ error: "Failed to download file" });
  }
});
```

**Flow**:
1. Extract file path from URL parameters
2. Convert API path to local filesystem path
3. Check user access permissions
4. If authorized, serve file
5. Handle errors (404 for not found, 403 for access denied, 500 for server errors)

## Upload Endpoints

### Campaign Image Upload
**Endpoint**: `POST /api/campaigns/upload-image`
**Auth**: Required
**Storage**: `public/campaigns/`
**Example Response**:
```json
{
  "url": "/api/files/public/campaigns/campaign-1234567890-image.jpg"
}
```

### Event Image Upload
**Endpoint**: `POST /api/events/upload-image`
**Auth**: Required
**Storage**: `public/events/`
**Example Response**:
```json
{
  "url": "/api/files/public/events/event-1234567890-banner.png"
}
```

### Receipt Upload
**Endpoint**: `POST /api/org/:orgId/donations/upload-receipt`
**Auth**: Required (org admin only)
**Storage**: `private/receipts/`
**Example Response**:
```json
{
  "url": "/api/files/private/receipts/receipt-1234567890-document.pdf"
}
```

### Landing Page Image Upload
**Endpoint**: `POST /api/org/:orgId/landing-page/upload-image`
**Auth**: Required (org admin only)
**Storage**: `public/landing-pages/`
**Example Response**:
```json
{
  "url": "/api/files/public/landing-pages/landing-page-1234567890-image.jpg"
}
```

## Environment Configuration

### Environment Variable

**`LOCAL_STORAGE_DIR`** (Optional)
- **Default**: `"./storage"`
- **Purpose**: Base directory for file storage
- **Example**: `LOCAL_STORAGE_DIR=./data/storage`

### Initialization

Storage directories are automatically created when the server starts:

```typescript
// In server/index.ts
(async () => {
  // Initialize local file storage directories
  await initializeStorage();
  
  // ... rest of server setup
})();
```

## Migration Notes

### What Changed
1. **Removed Replit Dependencies**: No longer uses Replit sidecar endpoints
2. **Removed Google Cloud Storage**: No longer uses `@google-cloud/storage`
3. **Simplified Access Control**: Public/private determined by directory structure
4. **Unified Endpoint**: All files served through `/api/files/*`

### Backward Compatibility
- Old file paths stored in database will need to be migrated
- Files previously stored in cloud storage are not automatically migrated
- New uploads use the new system automatically

## Security Considerations

1. **Public Files**: Stored in `storage/public/` - accessible to anyone with the URL
2. **Private Files**: Stored in `storage/private/` - require session authentication
3. **Path Traversal**: Path normalization prevents directory traversal attacks
4. **File Validation**: Upload endpoints should validate file types and sizes (handled by multer middleware)

## Error Handling

### `ObjectNotFoundError`
- Thrown when file doesn't exist
- Returns 404 status code

### Access Denied
- Returns 403 status code when user lacks permission

### Server Errors
- Returns 500 status code for unexpected errors
- Errors are logged to console

## Future Enhancements

Potential improvements:
1. **File Metadata Storage**: Store file metadata (size, upload date, owner) in database
2. **File Versioning**: Support multiple versions of the same file
3. **File Cleanup**: Automatic cleanup of orphaned files
4. **CDN Integration**: Option to serve public files through CDN
5. **File Compression**: Automatic image compression for large files
6. **Thumbnail Generation**: Automatic thumbnail generation for images

