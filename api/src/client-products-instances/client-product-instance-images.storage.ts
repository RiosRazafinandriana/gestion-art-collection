import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CLIENT } from '../config/supabase.provider';
import {
  INSTANCE_IMAGES_BUCKET,
  INSTANCE_IMAGE_SIGNED_URL_TTL_SECONDS,
  type InstanceImageMimeType,
} from './domain/instance-images.domain';

@Injectable()
export class ClientProductInstanceImagesStorage {
  constructor(
    @Inject(SUPABASE_CLIENT)
    private readonly supabase: SupabaseClient,
  ) {}

  async upload(
    storagePath: string,
    buffer: Buffer,
    contentType: InstanceImageMimeType,
  ): Promise<void> {
    const { error } = await this.supabase.storage
      .from(INSTANCE_IMAGES_BUCKET)
      .upload(storagePath, buffer, {
        contentType,
        upsert: false,
      });

    if (error) {
      throw new InternalServerErrorException('Unable to upload image');
    }
  }

  async remove(storagePaths: string[]): Promise<void> {
    if (storagePaths.length === 0) {
      return;
    }

    const { error } = await this.supabase.storage
      .from(INSTANCE_IMAGES_BUCKET)
      .remove(storagePaths);

    if (error) {
      throw new InternalServerErrorException('Unable to remove images');
    }
  }

  async createSignedUrls(
    storagePaths: string[],
  ): Promise<Map<string, string>> {
    if (storagePaths.length === 0) {
      return new Map();
    }

    const { data, error } = await this.supabase.storage
      .from(INSTANCE_IMAGES_BUCKET)
      .createSignedUrls(
        storagePaths,
        INSTANCE_IMAGE_SIGNED_URL_TTL_SECONDS,
      );

    if (error || !data) {
      throw new InternalServerErrorException(
        'Unable to create signed image URLs',
      );
    }

    const signedUrls = new Map<string, string>();

    for (const result of data) {
      if (result.error || !result.path || !result.signedUrl) {
        throw new InternalServerErrorException(
          'Unable to create signed image URLs',
        );
      }

      signedUrls.set(result.path, result.signedUrl);
    }

    if (signedUrls.size !== new Set(storagePaths).size) {
      throw new InternalServerErrorException(
        'Unable to create signed image URLs',
      );
    }

    return signedUrls;
  }
}
