import {AboutRafeeq} from './ui/AboutRafeeq';
import {GoHint} from './ui/GoHint';
import {PauseWidget} from './ui/PauseWidget';
import {CoachingBubble} from './ui/CoachingBubble';
import {RingCheckpoint} from './ui/RingCheckpoint';
import {StrictWidget} from './ui/StrictWidget';
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Companion } from "./ui/Companion";

if(new URLSearchParams(window.location.search).get('coaching')==='true')document.documentElement.classList.add('coaching-surface');

if(new URLSearchParams(window.location.search).get('pauseWidget')==='true')document.documentElement.classList.add('pause-widget-surface');

if(new URLSearchParams(window.location.search).get('goHint')==='true')document.documentElement.classList.add('go-hint-surface');

if (!window.location.search) {
  try { document.documentElement.dataset.rafeeqTheme=localStorage.getItem('rafeeq.theme')==='dark'?'dark':'light'; } catch {}
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {new URLSearchParams(window.location.search).get('goHint')==='true'?<GoHint/>:new URLSearchParams(window.location.search).get('pauseWidget')==='true'?<PauseWidget/>:new URLSearchParams(window.location.search).get('coaching')==='true'?<CoachingBubble/>:new URLSearchParams(window.location.search).get('checkpoint')==='true'?<RingCheckpoint/>:new URLSearchParams(window.location.search).get('ringWidget')==='true'?<StrictWidget variant="ring"/>:<><Companion/><AboutRafeeq/></>}
  </StrictMode>,
);
