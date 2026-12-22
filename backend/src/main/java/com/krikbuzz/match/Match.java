
package com.krikbuzz.match;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "matches")
public class Match {

    @Id
    @Column(length = 50)
    private String id;

    @Column(nullable = false)
    private String team1;

    @Column(nullable = false)
    private String team2;

    @Column(nullable = false)
    private String status = "LIVE";

    private String venue;

    private int team1Score = 0;

    private int team1Wickets = 0;

    private double team1Overs = 0.0;

    private int team2Score = 0;

    private int team2Wickets = 0;

    private double team2Overs = 0.0;

    private String currentInnings = "TEAM1";

    private LocalDateTime createdAt = LocalDateTime.now();

    public Match() {
    }

    public Match(String id, String team1, String team2, String venue) {
        this.id = id;
        this.team1 = team1;
        this.team2 = team2;
        this.venue = venue;
        this.status = "LIVE";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTeam1() {
        return team1;
    }

    public void setTeam1(String team1) {
        this.team1 = team1;
    }

    public String getTeam2() {
        return team2;
    }

    public void setTeam2(String team2) {
        this.team2 = team2;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getVenue() {
        return venue;
    }

    public void setVenue(String venue) {
        this.venue = venue;
    }

    public int getTeam1Score() {
        return team1Score;
    }

    public void setTeam1Score(int team1Score) {
        this.team1Score = team1Score;
    }

    public int getTeam1Wickets() {
        return team1Wickets;
    }

    public void setTeam1Wickets(int team1Wickets) {
        this.team1Wickets = team1Wickets;
    }

    public double getTeam1Overs() {
        return team1Overs;
    }

    public void setTeam1Overs(double team1Overs) {
        this.team1Overs = team1Overs;
    }

    public int getTeam2Score() {
        return team2Score;
    }

    public void setTeam2Score(int team2Score) {
        this.team2Score = team2Score;
    }

    public int getTeam2Wickets() {
        return team2Wickets;
    }

    public void setTeam2Wickets(int team2Wickets) {
        this.team2Wickets = team2Wickets;
    }

    public double getTeam2Overs() {
        return team2Overs;
    }

    public void setTeam2Overs(double team2Overs) {
        this.team2Overs = team2Overs;
    }

    public String getCurrentInnings() {
        return currentInnings;
    }

    public void setCurrentInnings(String currentInnings) {
        this.currentInnings = currentInnings;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
