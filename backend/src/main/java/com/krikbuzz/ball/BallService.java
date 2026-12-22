
package com.krikbuzz.ball;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class BallService {

    private final BallRepository ballRepository;

    public BallService(BallRepository ballRepository) {
        this.ballRepository = ballRepository;
    }

    public List<Ball> getBalls(String matchId, Long since) {
        if (since == null || since < 0) {
            return ballRepository.findByMatchIdOrderBySeqAsc(matchId);
        }

        return ballRepository.findByMatchIdAndSeqGreaterThanOrderBySeqAsc(
                matchId, since
        );
    }

    public Ball getLatestBall(String matchId) {
        return ballRepository.findTopByMatchIdOrderBySeqDesc(matchId)
                .orElse(null);
    }

    @Transactional
    public Ball saveBall(Ball ball) {
        Ball latest = getLatestBall(ball.getMatchId());

        long nextSeq = latest == null ? 1 : latest.getSeq() + 1;
        ball.setSeq(nextSeq);

        return ballRepository.save(ball);
    }
}
