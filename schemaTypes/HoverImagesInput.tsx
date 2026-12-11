import { useRef, useState } from 'react';
import { insert, setIfMissing, useClient, type ArrayOfObjectsInputProps } from 'sanity';
import { Button, Card, Flex, Stack, Text } from '@sanity/ui';

const MAX = 3;

/* The hover images list as normal (a grid you can drag to reorder), plus a
   button that picks several images at once. They upload side by side and
   go straight into the list, without opening a dialog for each one. */
export function HoverImagesInput(props: ArrayOfObjectsInputProps) {
  const client = useClient({ apiVersion: '2024-01-01' });
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState('');
  const room = MAX - (props.value?.length ?? 0) - uploading;

  async function handleFiles(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith('image/')).slice(0, Math.max(0, room));
    if (!files.length) return;
    setError('');
    setUploading((n) => n + files.length);
    try {
      const assets = await Promise.all(
        files.map((file) => client.assets.upload('image', file, { filename: file.name })),
      );
      const items = assets.map((asset) => ({
        _type: 'image',
        _key: crypto.randomUUID().replace(/-/g, '').slice(0, 12),
        asset: { _type: 'reference', _ref: asset._id },
      }));
      props.onChange([setIfMissing([]), insert(items, 'after', [-1])]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading((n) => n - files.length);
    }
  }

  return (
    <Stack gap={3}>
      {props.renderDefault(props)}
      {room > 0 || uploading > 0 ? (
        <Flex align="center" gap={3}>
          <Button
            mode="ghost"
            text={uploading ? `Uploading ${uploading}…` : `Upload images (up to ${room})`}
            disabled={uploading > 0 || props.readOnly}
            onClick={() => fileInput.current?.click()}
          />
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              void handleFiles(e.currentTarget.files);
              e.currentTarget.value = '';
            }}
          />
        </Flex>
      ) : null}
      {error ? (
        <Card padding={3} radius={2} tone="critical">
          <Text size={1}>{error}</Text>
        </Card>
      ) : null}
    </Stack>
  );
}
