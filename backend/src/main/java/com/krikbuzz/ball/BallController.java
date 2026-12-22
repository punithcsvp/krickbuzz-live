
package com.krikbuzz.ball;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/matches/{matchId}/balls")
public class BallController {

    private final BallService ballService;

    public BallController(BallService ballService) {
        this.ballService = ballService;
    }

    @GetMapping
    public ResponseEntity<List<Ball>> getBalls(
            @PathVariable String matchId,
            @RequestParam(required = false) Long since
    ) {
        return ResponseEntity.ok(
                ballService.getBalls(matchId, since)
        );
    }

    @GetMapping("/latest")
    public ResponseEntity<Ball> getLatestBall(
            @PathVariable String matchId
    ) {
        Ball ball = ballService.getLatestBall(matchId);

        if (ball == null) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(ball);
    }
}
