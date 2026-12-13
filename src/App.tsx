import { useEffect, useState } from 'react';
import BattleArena from './BattleArena';
import { BattleReportModal } from './components/BattleReportModal';
import { Shell } from './components/Shell';
import { Admin } from './screens/Admin';
import { useGame } from './state/GameContext';
import { CharacterCreate } from './screens/CharacterCreate';
import { Lobby } from './screens/Lobby';
import { Leaderboard } from './screens/Leaderboard';
import { Profile } from './screens/Profile';
import { Quests } from './screens/Quests';
import { Shop } from './screens/Shop';
import { Gacha } from './screens/Gacha';
import type { ScreenId } from './types';

export default function App() {
  const { profile, lastReport, applyBattle, dismissReport } = useGame();
  const [screen, setScreen] = useState<ScreenId>('lobby');
  const [inBattle, setInBattle] = useState(false);

  useEffect(() => {
    if (!profile) {
      setInBattle(false);
      setScreen('lobby');
    }
  }, [profile]);

  if (!profile) {
    return <CharacterCreate />;
  }

  if (inBattle) {
    return (
      <BattleArena
        language={profile.league}
        selectedClass={profile.classType}
        equippedSkins={profile.equipped}
        onBattleEnd={(result) => {
          applyBattle(result);
          setInBattle(false);
        }}
        onExit={() => setInBattle(false)}
      />
    );
  }

  return (
    <>
      <Shell screen={screen} onNavigate={setScreen}>
        {screen === 'lobby' ? (
          <Lobby onStartBattle={() => setInBattle(true)} onNavigate={setScreen} />
        ) : null}
        {screen === 'profile' ? <Profile onNavigate={setScreen} /> : null}
        {screen === 'shop' ? <Shop onNavigate={setScreen} /> : null}
        {screen === 'gacha' ? <Gacha onNavigate={setScreen} /> : null}
        {screen === 'quests' ? <Quests onNavigate={setScreen} /> : null}
        {screen === 'leaderboard' ? <Leaderboard onNavigate={setScreen} /> : null}
        {screen === 'admin' ? <Admin onNavigate={setScreen} /> : null}
      </Shell>

      {lastReport ? (
        <BattleReportModal
          report={lastReport}
          onClose={dismissReport}
          onAgain={() => {
            dismissReport();
            setInBattle(true);
          }}
        />
      ) : null}
    </>
  );
}
