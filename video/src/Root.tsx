import React from 'react'
import { Composition } from 'remotion'
import { Story } from './Story'
import { DURATION, FPS, type Lang } from './timeline'

// Render one language with --props (e.g. a JSON file containing {"lang":"fr"}); English by default.
export const RemotionRoot: React.FC = () => (
  <Composition id="TekmenStory" component={Story} durationInFrames={Math.round(DURATION * FPS)} fps={FPS} width={1920} height={1080} defaultProps={{ lang: 'en' as Lang }} />
)
