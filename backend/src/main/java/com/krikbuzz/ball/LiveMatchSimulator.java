
package com.krikbuzz.ball;

import com.krikbuzz.match.Match;
import com.krikbuzz.match.MatchRepository;
import com.krikbuzz.websocket.MatchWebSocketHandler;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.Random;

@Component
public class LiveMatchSimulator {

    private final BallRepository ballRepository;
    private final MatchRepository matchRepository;
    private final MatchWebSocketHandler webSocketHandler;

    private final Random random = new Random();

    public LiveMatchSimulator(
            BallRepository ballRepository,
            MatchRepository matchRepository,
            MatchWebSocketHandler webSocketHandler
    ) {
        this.ballRepository = ballRepository;
        this.matchRepository = matchRepository;
        this.webSocketHandler = webSocketHandler;
    }

    @Scheduled(fixedDelay = 3000)
    @Transactional
    public void generateDelivery() {

        Match match = matchRepository.findByIdForUpdate("demo")
                .orElse(null);

        if (match == null || !"LIVE".equals(match.getStatus())) {
            return;
        }

        Ball latest = ballRepository
                .findTopByMatchIdOrderBySeqDesc("demo")
                .orElse(null);

        long nextSeq = latest == null ? 1 : latest.getSeq() + 1;

        int overNumber = latest == null ? 0 : latest.getOverNumber();
        int ballInOver = latest == null ? 0 : latest.getBallInOver() + 1;

        if (ballInOver > 6) {
            overNumber++;
            ballInOver = 1;
        }

        int[] possibleRuns = {0, 0, 1, 1, 2, 3, 4, 6};
        int runs = possibleRuns[random.nextInt(possibleRuns.length)];

        boolean wicket = random.nextInt(12) == 0;

        Ball ball = new Ball();
        ball.setMatchId("demo");
        ball.setSeq(nextSeq);
        ball.setOverNumber(overNumber);
        ball.setBallInOver(ballInOver);
        ball.setBatter("Demo Batter");
        ball.setBowler("Demo Bowler");
        ball.setRuns(wicket ? 0 : runs);
        ball.setExtras(0);
        ball.setWicket(wicket);
        ball.setWicketType(wicket ? "Bowled" : null);

        String result = wicket ? "WICKET!" :
                runs == 0 ? "No run" : runs + " run(s)";

        ball.setCommentary(
                overNumber + "." + ballInOver + " - " + result
        );

        ballRepository.save(ball);

        if ("TEAM1".equals(match.getCurrentInnings())) {
            match.setTeam1Score(match.getTeam1Score() + ball.getRuns());

            if (wicket) {
                match.setTeam1Wickets(match.getTeam1Wickets() + 1);
            }

            match.setTeam1Overs(overNumber + ballInOver / 10.0);

        } else {
            match.setTeam2Score(match.getTeam2Score() + ball.getRuns());

            if (wicket) {
                match.setTeam2Wickets(match.getTeam2Wickets() + 1);
            }

            match.setTeam2Overs(overNumber + ballInOver / 10.0);
        }

        matchRepository.save(match);

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        webSocketHandler.broadcastBall(ball);
                    }
                }
        );

        System.out.println(
                "Krikbuzz Live: " + ball.getCommentary()
                        + " | Seq: " + nextSeq
        );
    }
}
