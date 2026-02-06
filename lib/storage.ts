import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

export interface Player {
  id: string;
  username: string;
  passwordHash: string;
  pseudo: string;
  platform: 'PS' | 'Xbox' | 'PC' | 'Mobile';
  team: string;
  region: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'pro';
  championshipIds: string[];
  createdAt: string;
}

export interface Championship {
  id: string;
  name: string;
  description: string;
  type: 'round-robin' | 'groups';
  organizerId: string;
  organizerName: string;
  platform: 'PS' | 'Xbox' | 'PC' | 'Mobile' | 'All';
  region: string;
  maxPlayers: number;
  playerIds: string[];
  matchdays: number;
  startDate: string;
  endDate: string;
  status: 'preparation' | 'active' | 'completed';
  visibility: 'public' | 'private';
  pendingRequests: string[];
  createdAt: string;
}

export interface Match {
  id: string;
  championshipId: string;
  matchday: number;
  playerAId: string;
  playerAName: string;
  playerBId: string;
  playerBName: string;
  scoreA: number | null;
  scoreB: number | null;
  status: 'scheduled' | 'submitted' | 'validated';
  submittedBy: string | null;
  proofUri: string | null;
  createdAt: string;
}

export interface Standing {
  playerId: string;
  playerName: string;
  championshipId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  rank: number;
  title: string | null;
}

export interface CodeSubmission {
  id: string;
  playerId: string;
  championshipId: string;
  status: 'not_requested' | 'requested' | 'received' | 'validated';
  codeHash: string | null;
  requestedAt: string | null;
  receivedAt: string | null;
}

const KEYS = {
  PLAYERS: 'eliga_players',
  CHAMPIONSHIPS: 'eliga_championships',
  MATCHES: 'eliga_matches',
  STANDINGS: 'eliga_standings',
  CODES: 'eliga_codes',
  CURRENT_USER: 'eliga_current_user',
};

async function hashPassword(password: string): Promise<string> {
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    password
  );
  return digest;
}

async function getAll<T>(key: string): Promise<T[]> {
  const data = await AsyncStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

async function saveAll<T>(key: string, items: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(items));
}

export async function registerPlayer(
  username: string,
  password: string,
  pseudo: string,
  platform: Player['platform'],
  team: string,
  region: string,
  level: Player['level']
): Promise<Player> {
  const players = await getAll<Player>(KEYS.PLAYERS);
  const existing = players.find((p) => p.username === username);
  if (existing) throw new Error('Username already taken');

  const passwordHash = await hashPassword(password);
  const player: Player = {
    id: Crypto.randomUUID(),
    username,
    passwordHash,
    pseudo,
    platform,
    team,
    region,
    level,
    championshipIds: [],
    createdAt: new Date().toISOString(),
  };

  players.push(player);
  await saveAll(KEYS.PLAYERS, players);
  await AsyncStorage.setItem(KEYS.CURRENT_USER, player.id);
  return player;
}

export async function loginPlayer(
  username: string,
  password: string
): Promise<Player> {
  const players = await getAll<Player>(KEYS.PLAYERS);
  const passwordHash = await hashPassword(password);
  const player = players.find(
    (p) => p.username === username && p.passwordHash === passwordHash
  );
  if (!player) throw new Error('Invalid credentials');
  await AsyncStorage.setItem(KEYS.CURRENT_USER, player.id);
  return player;
}

export async function logoutPlayer(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.CURRENT_USER);
}

export async function getCurrentPlayer(): Promise<Player | null> {
  const userId = await AsyncStorage.getItem(KEYS.CURRENT_USER);
  if (!userId) return null;
  const players = await getAll<Player>(KEYS.PLAYERS);
  return players.find((p) => p.id === userId) || null;
}

export async function updatePlayer(
  id: string,
  updates: Partial<Pick<Player, 'pseudo' | 'platform' | 'team' | 'region' | 'level'>>
): Promise<Player> {
  const players = await getAll<Player>(KEYS.PLAYERS);
  const idx = players.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error('Player not found');
  players[idx] = { ...players[idx], ...updates };
  await saveAll(KEYS.PLAYERS, players);
  return players[idx];
}

export async function getPlayer(id: string): Promise<Player | null> {
  const players = await getAll<Player>(KEYS.PLAYERS);
  return players.find((p) => p.id === id) || null;
}

export async function createChampionship(
  data: Omit<Championship, 'id' | 'playerIds' | 'pendingRequests' | 'createdAt' | 'status'>
): Promise<Championship> {
  const championships = await getAll<Championship>(KEYS.CHAMPIONSHIPS);
  const championship: Championship = {
    ...data,
    id: Crypto.randomUUID(),
    playerIds: [data.organizerId],
    pendingRequests: [],
    status: 'preparation',
    createdAt: new Date().toISOString(),
  };
  championships.push(championship);
  await saveAll(KEYS.CHAMPIONSHIPS, championships);

  const players = await getAll<Player>(KEYS.PLAYERS);
  const pIdx = players.findIndex((p) => p.id === data.organizerId);
  if (pIdx !== -1) {
    players[pIdx].championshipIds.push(championship.id);
    await saveAll(KEYS.PLAYERS, players);
  }

  return championship;
}

export async function getChampionships(): Promise<Championship[]> {
  return getAll<Championship>(KEYS.CHAMPIONSHIPS);
}

export async function getChampionship(id: string): Promise<Championship | null> {
  const championships = await getAll<Championship>(KEYS.CHAMPIONSHIPS);
  return championships.find((c) => c.id === id) || null;
}

export async function joinChampionship(
  championshipId: string,
  playerId: string
): Promise<Championship> {
  const championships = await getAll<Championship>(KEYS.CHAMPIONSHIPS);
  const idx = championships.findIndex((c) => c.id === championshipId);
  if (idx === -1) throw new Error('Championship not found');
  const champ = championships[idx];

  if (champ.playerIds.includes(playerId)) throw new Error('Already joined');
  if (champ.playerIds.length >= champ.maxPlayers) throw new Error('Championship is full');

  if (champ.visibility === 'private') {
    if (!champ.pendingRequests.includes(playerId)) {
      champ.pendingRequests.push(playerId);
    }
  } else {
    champ.playerIds.push(playerId);
    const players = await getAll<Player>(KEYS.PLAYERS);
    const pIdx = players.findIndex((p) => p.id === playerId);
    if (pIdx !== -1) {
      players[pIdx].championshipIds.push(championshipId);
      await saveAll(KEYS.PLAYERS, players);
    }
  }

  championships[idx] = champ;
  await saveAll(KEYS.CHAMPIONSHIPS, championships);
  return champ;
}

export async function approveRequest(
  championshipId: string,
  playerId: string
): Promise<Championship> {
  const championships = await getAll<Championship>(KEYS.CHAMPIONSHIPS);
  const idx = championships.findIndex((c) => c.id === championshipId);
  if (idx === -1) throw new Error('Championship not found');
  const champ = championships[idx];

  champ.pendingRequests = champ.pendingRequests.filter((id) => id !== playerId);
  if (!champ.playerIds.includes(playerId)) {
    champ.playerIds.push(playerId);
  }

  championships[idx] = champ;
  await saveAll(KEYS.CHAMPIONSHIPS, championships);

  const players = await getAll<Player>(KEYS.PLAYERS);
  const pIdx = players.findIndex((p) => p.id === playerId);
  if (pIdx !== -1) {
    if (!players[pIdx].championshipIds.includes(championshipId)) {
      players[pIdx].championshipIds.push(championshipId);
    }
    await saveAll(KEYS.PLAYERS, players);
  }

  return champ;
}

function generateRoundRobinSchedule(
  playerIds: string[],
  players: Player[],
  championshipId: string
): Match[] {
  const matches: Match[] = [];
  const n = playerIds.length;
  const ids = [...playerIds];

  if (n % 2 !== 0) {
    ids.push('BYE');
  }

  const numRounds = ids.length - 1;
  const half = ids.length / 2;

  for (let round = 0; round < numRounds; round++) {
    for (let i = 0; i < half; i++) {
      const home = ids[i];
      const away = ids[ids.length - 1 - i];

      if (home === 'BYE' || away === 'BYE') continue;

      const playerA = players.find((p) => p.id === home);
      const playerB = players.find((p) => p.id === away);

      matches.push({
        id: Crypto.randomUUID(),
        championshipId,
        matchday: round + 1,
        playerAId: home,
        playerAName: playerA?.pseudo || 'Unknown',
        playerBId: away,
        playerBName: playerB?.pseudo || 'Unknown',
        scoreA: null,
        scoreB: null,
        status: 'scheduled',
        submittedBy: null,
        proofUri: null,
        createdAt: new Date().toISOString(),
      });
    }

    const last = ids.pop()!;
    ids.splice(1, 0, last);
  }

  return matches;
}

export async function startChampionship(championshipId: string): Promise<{
  championship: Championship;
  matches: Match[];
}> {
  const championships = await getAll<Championship>(KEYS.CHAMPIONSHIPS);
  const idx = championships.findIndex((c) => c.id === championshipId);
  if (idx === -1) throw new Error('Championship not found');

  const champ = championships[idx];
  if (champ.playerIds.length < 2) throw new Error('Need at least 2 players');

  champ.status = 'active';
  championships[idx] = champ;
  await saveAll(KEYS.CHAMPIONSHIPS, championships);

  const allPlayers = await getAll<Player>(KEYS.PLAYERS);
  const matches = generateRoundRobinSchedule(champ.playerIds, allPlayers, championshipId);
  const existingMatches = await getAll<Match>(KEYS.MATCHES);
  await saveAll(KEYS.MATCHES, [...existingMatches, ...matches]);

  const standings: Standing[] = champ.playerIds.map((pid) => {
    const player = allPlayers.find((p) => p.id === pid);
    return {
      playerId: pid,
      playerName: player?.pseudo || 'Unknown',
      championshipId,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
      rank: 1,
      title: null,
    };
  });
  const existingStandings = await getAll<Standing>(KEYS.STANDINGS);
  await saveAll(KEYS.STANDINGS, [...existingStandings, ...standings]);

  return { championship: champ, matches };
}

export async function getMatchesForChampionship(championshipId: string): Promise<Match[]> {
  const matches = await getAll<Match>(KEYS.MATCHES);
  return matches.filter((m) => m.championshipId === championshipId);
}

export async function submitMatchResult(
  matchId: string,
  scoreA: number,
  scoreB: number,
  submittedBy: string,
  proofUri?: string
): Promise<Match> {
  const matches = await getAll<Match>(KEYS.MATCHES);
  const idx = matches.findIndex((m) => m.id === matchId);
  if (idx === -1) throw new Error('Match not found');

  matches[idx].scoreA = scoreA;
  matches[idx].scoreB = scoreB;
  matches[idx].status = 'submitted';
  matches[idx].submittedBy = submittedBy;
  if (proofUri) matches[idx].proofUri = proofUri;

  await saveAll(KEYS.MATCHES, matches);
  await recalculateStandings(matches[idx].championshipId);
  return matches[idx];
}

export async function validateMatch(matchId: string): Promise<Match> {
  const matches = await getAll<Match>(KEYS.MATCHES);
  const idx = matches.findIndex((m) => m.id === matchId);
  if (idx === -1) throw new Error('Match not found');

  matches[idx].status = 'validated';
  await saveAll(KEYS.MATCHES, matches);
  await recalculateStandings(matches[idx].championshipId);

  await checkChampionshipCompletion(matches[idx].championshipId);

  return matches[idx];
}

async function recalculateStandings(championshipId: string): Promise<void> {
  const matches = await getAll<Match>(KEYS.MATCHES);
  const champMatches = matches.filter(
    (m) => m.championshipId === championshipId && (m.status === 'submitted' || m.status === 'validated')
  );

  const allStandings = await getAll<Standing>(KEYS.STANDINGS);
  const champStandings = allStandings.filter((s) => s.championshipId === championshipId);

  for (const s of champStandings) {
    s.played = 0;
    s.won = 0;
    s.drawn = 0;
    s.lost = 0;
    s.goalsFor = 0;
    s.goalsAgainst = 0;
    s.goalDifference = 0;
    s.points = 0;
  }

  for (const match of champMatches) {
    if (match.scoreA === null || match.scoreB === null) continue;

    const standingA = champStandings.find((s) => s.playerId === match.playerAId);
    const standingB = champStandings.find((s) => s.playerId === match.playerBId);

    if (standingA) {
      standingA.played++;
      standingA.goalsFor += match.scoreA;
      standingA.goalsAgainst += match.scoreB;
      if (match.scoreA > match.scoreB) {
        standingA.won++;
        standingA.points += 3;
      } else if (match.scoreA === match.scoreB) {
        standingA.drawn++;
        standingA.points += 1;
      } else {
        standingA.lost++;
      }
      standingA.goalDifference = standingA.goalsFor - standingA.goalsAgainst;
    }

    if (standingB) {
      standingB.played++;
      standingB.goalsFor += match.scoreB;
      standingB.goalsAgainst += match.scoreA;
      if (match.scoreB > match.scoreA) {
        standingB.won++;
        standingB.points += 3;
      } else if (match.scoreB === match.scoreA) {
        standingB.drawn++;
        standingB.points += 1;
      } else {
        standingB.lost++;
      }
      standingB.goalDifference = standingB.goalsFor - standingB.goalsAgainst;
    }
  }

  champStandings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    return b.goalsFor - a.goalsFor;
  });

  champStandings.forEach((s, i) => {
    s.rank = i + 1;
    s.title = null;
  });

  const otherStandings = allStandings.filter((s) => s.championshipId !== championshipId);
  await saveAll(KEYS.STANDINGS, [...otherStandings, ...champStandings]);
}

async function checkChampionshipCompletion(championshipId: string): Promise<void> {
  const matches = await getAll<Match>(KEYS.MATCHES);
  const champMatches = matches.filter((m) => m.championshipId === championshipId);
  const allCompleted = champMatches.every((m) => m.status === 'validated');

  if (!allCompleted) return;

  const championships = await getAll<Championship>(KEYS.CHAMPIONSHIPS);
  const idx = championships.findIndex((c) => c.id === championshipId);
  if (idx === -1) return;

  championships[idx].status = 'completed';
  await saveAll(KEYS.CHAMPIONSHIPS, championships);

  const allStandings = await getAll<Standing>(KEYS.STANDINGS);
  const champStandings = allStandings
    .filter((s) => s.championshipId === championshipId)
    .sort((a, b) => a.rank - b.rank);

  if (champStandings.length >= 1) champStandings[0].title = 'Champion';
  if (champStandings.length >= 2) champStandings[1].title = 'Vice-Champion';
  if (champStandings.length >= 3) champStandings[2].title = 'Third';

  const otherStandings = allStandings.filter((s) => s.championshipId !== championshipId);
  await saveAll(KEYS.STANDINGS, [...otherStandings, ...champStandings]);

  const codes = await getAll<CodeSubmission>(KEYS.CODES);
  const topPlayerIds = champStandings.slice(0, 3).map((s) => s.playerId);
  for (const pid of topPlayerIds) {
    if (!codes.find((c) => c.championshipId === championshipId && c.playerId === pid)) {
      codes.push({
        id: Crypto.randomUUID(),
        playerId: pid,
        championshipId,
        status: 'requested',
        codeHash: null,
        requestedAt: new Date().toISOString(),
        receivedAt: null,
      });
    }
  }
  await saveAll(KEYS.CODES, codes);
}

export async function getStandings(championshipId: string): Promise<Standing[]> {
  const standings = await getAll<Standing>(KEYS.STANDINGS);
  return standings
    .filter((s) => s.championshipId === championshipId)
    .sort((a, b) => a.rank - b.rank);
}

export async function getCodeSubmissions(playerId: string): Promise<CodeSubmission[]> {
  const codes = await getAll<CodeSubmission>(KEYS.CODES);
  return codes.filter((c) => c.playerId === playerId);
}

export async function submitCode(
  submissionId: string,
  code: string
): Promise<CodeSubmission> {
  const codes = await getAll<CodeSubmission>(KEYS.CODES);
  const idx = codes.findIndex((c) => c.id === submissionId);
  if (idx === -1) throw new Error('Submission not found');

  const codeHash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    code
  );

  codes[idx].codeHash = codeHash;
  codes[idx].status = 'received';
  codes[idx].receivedAt = new Date().toISOString();
  await saveAll(KEYS.CODES, codes);
  return codes[idx];
}

export async function searchChampionships(filters: {
  query?: string;
  platform?: string;
  type?: string;
  status?: string;
  region?: string;
}): Promise<Championship[]> {
  let championships = await getAll<Championship>(KEYS.CHAMPIONSHIPS);

  championships = championships.filter((c) => c.visibility === 'public' || true);

  if (filters.query) {
    const q = filters.query.toLowerCase();
    championships = championships.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.organizerName.toLowerCase().includes(q)
    );
  }

  if (filters.platform && filters.platform !== 'All') {
    championships = championships.filter(
      (c) => c.platform === filters.platform || c.platform === 'All'
    );
  }

  if (filters.type) {
    championships = championships.filter((c) => c.type === filters.type);
  }

  if (filters.status) {
    championships = championships.filter((c) => c.status === filters.status);
  }

  if (filters.region) {
    const r = filters.region.toLowerCase();
    championships = championships.filter((c) => c.region.toLowerCase().includes(r));
  }

  return championships;
}

export async function getAllMatches(): Promise<Match[]> {
  return getAll<Match>(KEYS.MATCHES);
}

export async function getPlayerChampionships(playerId: string): Promise<Championship[]> {
  const championships = await getAll<Championship>(KEYS.CHAMPIONSHIPS);
  return championships.filter((c) => c.playerIds.includes(playerId));
}
