
package com.krikbuzz.ball;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "balls",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_match_ball_seq",
                        columnNames = {"match_id", "seq"}
                )
        }
)
public class Ball {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "match_id", nullable = false, length = 50)
    private String matchId;

    @Column(nullable = false)
    private Long seq;

    private int overNumber;

    private int ballInOver;

    private String batter;

    private String bowler;

    private int runs;

    private int extras;

    private String extraType;

    private boolean wicket;

    private String wicketType;

    private String commentary;

    private LocalDateTime createdAt = LocalDateTime.now();

    public Ball() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }

    public Long getSeq() { return seq; }
    public void setSeq(Long seq) { this.seq = seq; }

    public int getOverNumber() { return overNumber; }
    public void setOverNumber(int overNumber) { this.overNumber = overNumber; }

    public int getBallInOver() { return ballInOver; }
    public void setBallInOver(int ballInOver) { this.ballInOver = ballInOver; }

    public String getBatter() { return batter; }
    public void setBatter(String batter) { this.batter = batter; }

    public String getBowler() { return bowler; }
    public void setBowler(String bowler) { this.bowler = bowler; }

    public int getRuns() { return runs; }
    public void setRuns(int runs) { this.runs = runs; }

    public int getExtras() { return extras; }
    public void setExtras(int extras) { this.extras = extras; }

    public String getExtraType() { return extraType; }
    public void setExtraType(String extraType) { this.extraType = extraType; }

    public boolean isWicket() { return wicket; }
    public void setWicket(boolean wicket) { this.wicket = wicket; }

    public String getWicketType() { return wicketType; }
    public void setWicketType(String wicketType) { this.wicketType = wicketType; }

    public String getCommentary() { return commentary; }
    public void setCommentary(String commentary) { this.commentary = commentary; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
