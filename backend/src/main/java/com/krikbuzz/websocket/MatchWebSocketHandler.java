
package com.krikbuzz.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.ball.Ball;
import com.krikbuzz.ball.BallRepository;
import org.springframework.stereotype.Component;
import org.springframework.web.socket   .CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.net.URI;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class MatchWebSocketHandler extends TextWebSocketHandler {

    private final BallRepository ballRepository;
    private final ObjectMapper objectMapper;

    private final Map<String, WebSocketSession> sessions =
            new ConcurrentHashMap<>();

    public MatchWebSocketHandler(
            BallRepository ballRepository,
            ObjectMapper objectMapper
    ) {
        this.ballRepository = ballRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session)
            throws Exception {

        URI uri = session.getUri();

        if (uri == null) {
            session.close();
            return;
        }

        String query = uri.getQuery();

        if (query == null) {
            session.close();
            return;
        }

        String matchId = null;
        long since = 0;

        for (String part : query.split("&")) {
            if (part.startsWith("matchId=")) {
                matchId = part.substring("matchId=".length());
            } else if (part.startsWith("since=")) {
                try {
                    since = Long.parseLong(
                            part.substring("since=".length())
                    );
                } catch (NumberFormatException ignored) {
                    since = 0;
                }
            }
        }

        if (matchId == null || matchId.isBlank() || since < 0) {
            session.close();
            return;
        }

        sessions.put(session.getId(), session);
        session.getAttributes().put("matchId", matchId);

        Map<String, Object> message = Map.of(
                "type", "connected",
                "matchId", matchId
        );

        session.sendMessage(
                new TextMessage(objectMapper.writeValueAsString(message))
        );

        // Replay deliveries missed while disconnected.
        ballRepository
                .findByMatchIdAndSeqGreaterThanOrderBySeqAsc(
                        matchId, since
                )
                .forEach(ball -> {
                    try {
                        sendBall(session, ball);
                    } catch (Exception exception) {
                        System.err.println(
                                "Replay failed: " + exception.getMessage()
                        );
                    }
                });

        System.out.println(
                "WebSocket connected: " + matchId
                        + " | Reconnected after seq: " + since
        );
    }

    private void sendBall(WebSocketSession session, Ball ball)
            throws Exception {

        Map<String, Object> message = Map.of(
                "type", "ball",
                "seq", ball.getSeq(),
                "overNumber", ball.getOverNumber(),
                "ballInOver", ball.getBallInOver(),
                "runs", ball.getRuns(),
                "wicket", ball.isWicket(),
                "commentary", ball.getCommentary()
        );

        session.sendMessage(
                new TextMessage(objectMapper.writeValueAsString(message))
        );
    }

    public void broadcastBall(Ball ball) {

        sessions.values().forEach(session -> {
            try {
                Object matchId =
                        session.getAttributes().get("matchId");

                if (session.isOpen()
                        && ball.getMatchId().equals(matchId)) {

                    sendBall(session, ball);
                }

            } catch (Exception exception) {
                System.err.println(
                        "WebSocket broadcast failed: "
                                + exception.getMessage()
                );
            }
        });
    }

    @Override
    public void afterConnectionClosed(
            WebSocketSession session,
            CloseStatus status
    ) {
        sessions.remove(session.getId());
        System.out.println("WebSocket disconnected");
    }
}
