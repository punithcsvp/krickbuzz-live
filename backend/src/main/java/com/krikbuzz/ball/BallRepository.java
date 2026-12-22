
package com.krikbuzz.ball;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BallRepository extends JpaRepository<Ball, Long> {

    List<Ball> findByMatchIdOrderBySeqAsc(String matchId);

    List<Ball> findByMatchIdAndSeqGreaterThanOrderBySeqAsc(
            String matchId,
            Long seq
    );

    Optional<Ball> findTopByMatchIdOrderBySeqDesc(String matchId);
}
