import type { StringInputProps } from 'sanity';
import { Stack, Text } from '@sanity/ui';

// The card subtitle reads best at a line and a bit on desktop: long enough
// to wrap onto a second line, short enough to leave space at the end of it.
export const DETAIL_AIM = { min: 55, max: 75 };

/* The normal text box, with a live count underneath so the length can be
   judged while typing rather than after. */
export function DetailLengthInput(props: StringInputProps) {
  const length = (props.value ?? '').trim().length;
  const inRange = length >= DETAIL_AIM.min && length <= DETAIL_AIM.max;
  const hint =
    length === 0
      ? `Aim for ${DETAIL_AIM.min}–${DETAIL_AIM.max} characters`
      : length < DETAIL_AIM.min
        ? `${length} characters · ${DETAIL_AIM.min - length} more to reach ${DETAIL_AIM.min}–${DETAIL_AIM.max}`
        : length > DETAIL_AIM.max
          ? `${length} characters · ${length - DETAIL_AIM.max} over ${DETAIL_AIM.min}–${DETAIL_AIM.max}`
          : `${length} characters · good length`;
  return (
    <Stack gap={2}>
      {props.renderDefault(props)}
      <Text size={1} muted={!inRange || length === 0}>
        {hint}
      </Text>
    </Stack>
  );
}
