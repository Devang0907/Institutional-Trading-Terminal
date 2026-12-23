package com.example.user_service;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "limit_orders", indexes = @Index(columnList = "username,status"))
public class LimitOrder {
    @Id public UUID id;
    @Column(nullable = false) public String username;
    @Column(nullable = false) public String ticker;
    @Column(nullable = false) public String type;
    public int quantity;
    public double limitPrice;
    public Instant createdAt;
    public String status;
    public Long fillId;
}
