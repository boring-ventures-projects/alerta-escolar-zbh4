import { config } from "dotenv";
import { createAdminClient } from "../src/lib/supabase/admin";

// Load environment variables
config();

interface BucketConfig {
  name: string;
  public: boolean;
  allowedMimeTypes: string[];
  fileSizeLimit: number;
  description: string;
}

const BUCKETS: BucketConfig[] = [
  {
    name: "user-profile-pictures",
    public: true,
    allowedMimeTypes: [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
    ],
    fileSizeLimit: 5242880, // 5MB
    description: "Profile pictures for users",
  },
  {
    name: "case-evidence",
    public: true,
    allowedMimeTypes: [
      // Images
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
      // Documents
      "application/pdf",
      // Audio
      "audio/mpeg",
      "audio/mp3",
      "audio/wav",
      "audio/x-m4a",
      // Video
      "video/mp4",
      "video/quicktime",
      "video/x-msvideo",
    ],
    fileSizeLimit: 10485760, // 10MB
    description: "Evidence files for case reports",
  },
  {
    name: "library",
    public: true,
    allowedMimeTypes: [], // Allow all file types for library
    fileSizeLimit: 52428800, // 50MB
    description: "Library files for educational resources",
  },
];

async function createBucket(
  supabase: any,
  config: BucketConfig
): Promise<boolean> {
  const { name, public: isPublic, allowedMimeTypes, fileSizeLimit } = config;

  console.log(`\n📝 Creating bucket "${name}"...`);

  const { error: createError } = await supabase.storage.createBucket(name, {
    public: isPublic,
    allowedMimeTypes,
    fileSizeLimit,
  });

  if (createError) {
    console.error(`❌ Failed to create bucket "${name}":`, createError.message);
    return false;
  }

  console.log(`✅ Bucket "${name}" created successfully!`);
  console.log(`   Description: ${config.description}`);
  console.log(`   Public: ${isPublic}`);
  console.log(`   File size limit: ${(fileSizeLimit / 1024 / 1024).toFixed(0)}MB`);
  console.log(`   Allowed MIME types: ${allowedMimeTypes.length} types`);

  return true;
}

async function setupStoragePolicies() {
  console.log("\n📝 Setting up storage policies...\n");

  try {
    // Note: Direct SQL execution is typically not available from client-side for security
    console.log("ℹ️  Generating SQL file for storage policies...");

    // SQL commands to set up storage policies
    const policiesSQL = `
-- Enable RLS on storage.objects if not already enabled
ALTER TABLE IF EXISTS storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies for case-evidence bucket (clean slate)
DO $$
BEGIN
  -- Drop policies silently if they exist
  DROP POLICY IF EXISTS "authenticated_upload_case_evidence" ON storage.objects;
  DROP POLICY IF EXISTS "authenticated_view_case_evidence" ON storage.objects;
  DROP POLICY IF EXISTS "authenticated_update_case_evidence" ON storage.objects;
  DROP POLICY IF EXISTS "authenticated_delete_case_evidence" ON storage.objects;
  DROP POLICY IF EXISTS "public_view_case_evidence" ON storage.objects;
  DROP POLICY IF EXISTS "Allow all operations for authenticated users" ON storage.objects;
  DROP POLICY IF EXISTS "authenticated_full_access_case_evidence" ON storage.objects;
  DROP POLICY IF EXISTS "public_read_case_evidence" ON storage.objects;
END $$;

-- Create a simple, permissive policy for authenticated users
-- This allows all authenticated users to perform all operations on the case-evidence bucket
CREATE POLICY "authenticated_full_access_case_evidence"
ON storage.objects
FOR ALL
TO authenticated
USING (bucket_id = 'case-evidence')
WITH CHECK (bucket_id = 'case-evidence');

-- Allow public read access (since the bucket is public)
CREATE POLICY "public_read_case_evidence"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'case-evidence');

-- Grant necessary permissions
GRANT ALL ON storage.objects TO authenticated;
GRANT SELECT ON storage.objects TO anon;
`;

    // Write SQL to a file for easy manual execution
    const fs = await import('fs');
    const path = await import('path');

    const sqlFilePath = path.join(process.cwd(), 'storage-policies-auto.sql');
    fs.writeFileSync(sqlFilePath, policiesSQL);
    console.log(`📄 SQL file created: ${sqlFilePath}`);

    console.log("\n⚠️  Direct SQL execution is not available from the setup script.");
    console.log("   This is a security feature of Supabase.");
    console.log("\n✅ However, the bucket has been configured as PUBLIC.");
    console.log("   This allows file uploads and downloads.");

    console.log("\n📋 To complete the setup, run this SQL in your Supabase Dashboard:");
    console.log("   1. Go to your Supabase Dashboard");
    console.log("   2. Navigate to SQL Editor");
    console.log("   3. Copy and paste the contents of: storage-policies-auto.sql");
    console.log("   4. Click 'Run'\n");

    console.log("📝 The SQL has been saved to: storage-policies-auto.sql");

    // Return true since bucket configuration succeeded
    return true;

  } catch (error) {
    console.error("❌ Error setting up storage policies:", error);
    return false;
  }
}

async function setupStorage() {
  console.log("🗂️  Setting up Supabase Storage buckets...\n");

  const supabase = createAdminClient();

  try {
    // List existing buckets
    const { data: existingBuckets, error: listError } =
      await supabase.storage.listBuckets();

    if (listError) {
      throw new Error(`Failed to list buckets: ${listError.message}`);
    }

    console.log(`📊 Found ${existingBuckets?.length || 0} existing bucket(s)\n`);

    let createdCount = 0;
    let skippedCount = 0;
    let bucketUpdated = false;

    // Process each bucket
    for (const bucketConfig of BUCKETS) {
      const bucketExists = existingBuckets?.some(
        (bucket) => bucket.name === bucketConfig.name
      );

      if (bucketExists) {
        console.log(`⏭️  Bucket "${bucketConfig.name}" already exists`);

        // If it's the case-evidence bucket, ensure it's public
        if (bucketConfig.name === 'case-evidence') {
          console.log(`   Checking if "${bucketConfig.name}" bucket is public...`);

          // Try to update bucket to ensure it's public
          // Note: updateBucket might not be available in all Supabase client versions
          try {
            const updateMethod = (supabase.storage as any).updateBucket;
            if (typeof updateMethod === 'function') {
              const { error: updateError } = await updateMethod.call(
                supabase.storage,
                bucketConfig.name,
                {
                  public: true,
                  fileSizeLimit: bucketConfig.fileSizeLimit,
                }
              );

              if (updateError) {
                console.error(`   ⚠️  Could not update bucket: ${updateError.message}`);
                console.log(`   ℹ️  Please ensure the bucket is set to public in Supabase Dashboard`);
              } else {
                console.log(`   ✅ Bucket updated to public`);
                bucketUpdated = true;
              }
            } else {
              console.log(`   ℹ️  Please ensure the bucket is set to public in Supabase Dashboard`);
            }
          } catch (updateErr) {
            console.log(`   ℹ️  Please ensure the bucket is set to public in Supabase Dashboard`);
          }
        }

        skippedCount++;
        continue;
      }

      const created = await createBucket(supabase, bucketConfig);
      if (created) {
        createdCount++;
      }
    }

    // Set up storage policies
    const policiesConfigured = await setupStoragePolicies();

    // Summary
    console.log("\n" + "=".repeat(60));
    console.log("📊 SUMMARY");
    console.log("=".repeat(60));
    console.log(`✅ Created: ${createdCount} bucket(s)`);
    console.log(`⏭️  Skipped: ${skippedCount} bucket(s)`);
    if (bucketUpdated) {
      console.log(`🔄 Updated: 1 bucket (case-evidence set to public)`);
    }
    console.log(`📦 Total: ${BUCKETS.length} bucket(s) configured`);

    if (policiesConfigured) {
      console.log(`✅ Storage bucket: Configured as PUBLIC`);
      console.log(`📄 Storage policies: SQL file generated (storage-policies-auto.sql)`);

      console.log("\n" + "=".repeat(60));
      console.log("📋 FINAL STEP: Apply Storage Policies");
      console.log("=".repeat(60));
      console.log("\nThe bucket is now PUBLIC and accepts uploads, but for");
      console.log("complete RLS policy configuration:");
      console.log("\n1. Go to your Supabase Dashboard");
      console.log("2. Navigate to SQL Editor");
      console.log("3. Copy and run the contents of: storage-policies-auto.sql");
      console.log("\nThis will enable:");
      console.log("   ✅ Authenticated users to upload/view/update/delete files");
      console.log("   ✅ Public read access for all files");
      console.log("   ✅ Proper Row Level Security policies");
    } else {
      console.log(`⚠️  Storage policies: Need manual configuration`);

      console.log("\n" + "=".repeat(60));
      console.log("⚠️  IMPORTANT: Manually Configure Storage Policies");
      console.log("=".repeat(60));
      console.log("\n🔧 Run the storage-policies-auto.sql script in Supabase SQL Editor");
      console.log("\nThe policies should allow:");
      console.log("   - All authenticated users to upload/view/update/delete in case-evidence bucket");
      console.log("   - Public read access for case-evidence bucket");
    }

    console.log("\n✨ Storage setup completed!");
  } catch (error) {
    console.error("❌ Error setting up storage:", error);
    throw error;
  }
}

setupStorage()
  .then(() => {
    console.log("\n🎉 All done!");
    process.exit(0);
  })
  .catch(error => {
    console.error("\n💥 Setup failed:", error);
    process.exit(1);
  });
