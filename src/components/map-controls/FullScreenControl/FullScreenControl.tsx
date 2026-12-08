import { useFullscreenDocument } from '@mantine/hooks';
import * as React from 'react';

import { FullScreenIcon } from '@/components/ui/icons';

import { IconButton } from '../../Button/IconButton';

function FullScreenControl(): React.ReactElement {
  const { toggle, fullscreen } = useFullscreenDocument();

  return (
    <IconButton
      icon={<FullScreenIcon />}
      aria-label={fullscreen ? 'Exit Full Screen' : 'Full Screen'}
      isDisabled={!document.fullscreenEnabled}
      onPress={() => void toggle()}
      variant="mapButton"
      size="md"
    />
  );
}

export default FullScreenControl;
