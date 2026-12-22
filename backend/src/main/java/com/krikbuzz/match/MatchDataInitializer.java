
package com.krikbuzz.match;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class MatchDataInitializer implements CommandLineRunner {

    private final MatchService matchService;

    public MatchDataInitializer(MatchService matchService) {
        this.matchService = matchService;
    }

    @Override
    public void run(String... args) {
        Match match = matchService.createDemoMatch();

        System.out.println("Krikbuzz demo match initialized: "
                + match.getTeam1() + " vs " + match.getTeam2());
    }
}
