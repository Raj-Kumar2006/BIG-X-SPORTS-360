// Real-Time Live Stream Engine for EntitySport Cricket Exchange
// Combines: WebSocket feed + Supabase Realtime PUSH webhook channel + Low-latency Ball Event polling

import { supabase } from '../lib/supabase';
import {
  getEntitySportApiToken,
  getMatchBallEvent,
  getMatchOdds,
} from './cricketApi';
import type { MatchOddsResponse } from '../types';

export type StreamTransport = 'websocket' | 'push' | 'live-poll' | 'idle';

export interface LiveStreamPayload {
  match_id: number | string;
  ball_event?: string;
  live_odds?: MatchOddsResponse['live_odds'];
  session_odds?: MatchOddsResponse['session_odds'];
  raw?: any;
  receivedAt: number;
  source: StreamTransport;
}

export interface MatchStreamHandlers {
  onBallEvent?: (eventText: string, source: StreamTransport) => void;
  onOddsUpdate?: (odds: MatchOddsResponse, source: StreamTransport) => void;
  onPushPayload?: (payload: LiveStreamPayload) => void;
  onTransportChange?: (transport: StreamTransport) => void;
}

export interface LiveStreamSubscription {
  unsubscribe: () => void;
  getTransport: () => StreamTransport;
}

/**
 * Subscribe to real-time updates for a cricket match across all supported transports:
 * 1. EntitySport WebSocket (when VITE_ENTITYSPORT_WS_URL is configured / enabled)
 * 2. EntitySport PUSH Webhook stream via Supabase Realtime (`entitysport_push`)
 * 3. Fast Ball Event + Live Odds fallback polling for active live matches
 */
export function subscribeToMatchLiveStream(
  matchId: number | string,
  isLiveMatch: boolean,
  handlers: MatchStreamHandlers
): LiveStreamSubscription {
  const numericId = Number(matchId);
  let closed = false;
  let transport: StreamTransport = isLiveMatch ? 'live-poll' : 'idle';
  let ws: WebSocket | null = null;
  let ballTimer: ReturnType<typeof setInterval> | null = null;
  let oddsTimer: ReturnType<typeof setInterval> | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let lastBallEvent = '';

  const notifyTransport = (next: StreamTransport) => {
    transport = next;
    handlers.onTransportChange?.(next);
  };

  // Emit an incoming real-time payload (from WebSocket or PUSH webhook)
  const handleRealtimeMessage = (rawData: any, source: StreamTransport) => {
    if (closed || !rawData || typeof rawData !== 'object') return;
    const payload = rawData.response || rawData.data || rawData;
    const msgMatchId = Number(payload.match_id || payload.mid || payload.match_info?.match_id);
    if (msgMatchId && numericId && msgMatchId !== numericId) return;

    const ballText =
      typeof payload.ball_event === 'string'
        ? payload.ball_event
        : typeof payload.event === 'string'
          ? payload.event
          : '';
    if (ballText && ballText !== lastBallEvent) {
      lastBallEvent = ballText;
      handlers.onBallEvent?.(ballText, source);
    }

    if (payload.live_odds || payload.session_odds) {
      handlers.onOddsUpdate?.(
        {
          match_info: payload.match_info,
          live_odds: payload.live_odds,
          session_odds: payload.session_odds,
        },
        source
      );
    }

    handlers.onPushPayload?.({
      match_id: numericId || msgMatchId,
      ball_event: ballText || undefined,
      live_odds: payload.live_odds,
      session_odds: payload.session_odds,
      raw: payload,
      receivedAt: Date.now(),
      source,
    });
  };

  // 1. EntitySport PUSH Data listener via Supabase Realtime + Custom DOM event
  const pushChannel = supabase
    .channel(`entitysport_push_${matchId}`)
    .on('broadcast', { event: 'match_update' }, (msg) => {
      if (closed) return;
      notifyTransport('push');
      handleRealtimeMessage(msg.payload, 'push');
    })
    .subscribe();

  const handleWindowPush = (e: Event) => {
    const custom = e as CustomEvent;
    if (custom?.detail) {
      notifyTransport('push');
      handleRealtimeMessage(custom.detail, 'push');
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('entitysport_push_data', handleWindowPush);
  }

  // 2. EntitySport WebSocket client (connects when WS URL env is set or explicitly enabled)
  const configuredWsUrl = (import.meta.env.VITE_ENTITYSPORT_WS_URL || '').trim();
  const enableDefaultWs = import.meta.env.VITE_ENABLE_ENTITYSPORT_WS === 'true';
  const wsBaseUrl = configuredWsUrl || (enableDefaultWs ? 'wss://webhook.entitysport.com:8087' : '');

  const connectWebSocket = () => {
    if (closed || !wsBaseUrl || typeof WebSocket === 'undefined') return;
    try {
      const token = getEntitySportApiToken();
      const wsUrl = wsBaseUrl.includes('token=')
        ? wsBaseUrl
        : `${wsBaseUrl}${wsBaseUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;

      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        if (closed) return;
        notifyTransport('websocket');
        try {
          ws?.send(
            JSON.stringify({
              token,
              match_id: numericId,
              subscribe: ['scorecard', 'ball_event', 'odds'],
            })
          );
        } catch {
          // Ignore send handshake failure
        }
      };

      ws.onmessage = (event) => {
        if (closed || !event?.data) return;
        try {
          const parsed = JSON.parse(event.data);
          handleRealtimeMessage(parsed, 'websocket');
        } catch {
          // Ignore non-JSON heartbeat frames
        }
      };

      ws.onerror = () => {
        if (!closed && isLiveMatch) {
          notifyTransport('live-poll');
        }
      };

      ws.onclose = () => {
        ws = null;
        if (closed) return;
        if (isLiveMatch) {
          notifyTransport('live-poll');
          reconnectTimer = setTimeout(connectWebSocket, 15000);
        }
      };
    } catch {
      if (isLiveMatch) notifyTransport('live-poll');
    }
  };

  if (wsBaseUrl && isLiveMatch) {
    connectWebSocket();
  }

  // 3. Initial Ball Event & Live Odds sync + low-latency polling when match is live
  const syncBallEventOnce = async () => {
    if (closed || (typeof document !== 'undefined' && document.hidden)) return;
    try {
      const res = await getMatchBallEvent(matchId);
      if (!closed && res?.ball_event && res.ball_event !== lastBallEvent) {
        lastBallEvent = res.ball_event;
        handlers.onBallEvent?.(res.ball_event, transport);
      }
    } catch {
      // Ignore transient ball-event errors
    }
  };

  const syncOddsOnce = async () => {
    if (closed || (typeof document !== 'undefined' && document.hidden)) return;
    try {
      const odds = await getMatchOdds(matchId);
      if (!closed && odds) {
        handlers.onOddsUpdate?.(odds, transport);
      }
    } catch {
      // Ignore transient odds errors
    }
  };

  if (isLiveMatch) {
    notifyTransport(ws ? 'websocket' : 'live-poll');
    void syncBallEventOnce();
    void syncOddsOnce();
    // Balanced polling intervals to keep API hit usage low when WS/PUSH is inactive
    ballTimer = setInterval(syncBallEventOnce, 10000);
    oddsTimer = setInterval(syncOddsOnce, 25000);
  } else {
    notifyTransport('idle');
  }

  return {
    getTransport: () => transport,
    unsubscribe: () => {
      closed = true;
      if (ballTimer) clearInterval(ballTimer);
      if (oddsTimer) clearInterval(oddsTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) {
        try {
          ws.close();
        } catch {}
        ws = null;
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('entitysport_push_data', handleWindowPush);
      }
      void supabase.removeChannel(pushChannel);
    },
  };
}
