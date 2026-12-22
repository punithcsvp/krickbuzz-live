
package com.krikbuzz.match;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class MatchService {

    private final MatchRepository matchRepository;

    public MatchService(MatchRepository matchRepository) {
        this.matchRepository = matchRepository;
    }

    public List<Match> getAllMatches() {
        return matchRepository.findAll();
    }

    public Match getMatch(String id) {
        return matchRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Match not found: " + id));
    }

    @Transactional
    public Match createDemoMatch() {
        return matchRepository.findById("demo")
                .orElseGet(() -> matchRepository.save(
                        new Match(
                                "demo",
                                "India",
                                "Australia",
                                "Demo Cricket Stadium"
                        )
                ));
    }
}
