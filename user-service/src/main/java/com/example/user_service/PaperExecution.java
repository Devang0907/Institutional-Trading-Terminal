package com.example.user_service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PaperExecution {
    private final OrderRepository trades;
    private final LimitOrderRepository limits;
    private final JdbcTemplate db;
    private final BigDecimal openingBalance;

    public PaperExecution(OrderRepository trades, LimitOrderRepository limits, JdbcTemplate db,
                         @org.springframework.beans.factory.annotation.Value("${paper.opening-balance:100000}") BigDecimal openingBalance) {
        this.trades = trades;
        this.limits = limits;
        this.db = db;
        this.openingBalance = openingBalance;
    }

    public double openingBalance() {
        return openingBalance.doubleValue();
    }

    public record Request(UUID id, String ticker, String type, int quantity, double limitPrice) {}

    // Serialize reservations, market orders, cancellations and fills for the same account.
    private void lock(String username) {
        db.query("select pg_advisory_xact_lock(hashtextextended(?, 0))", rs -> { }, username);
    }

    private void checkAvailable(String username, String ticker, String side, int quantity, double price) {
        if (quantity <= 0 || !Double.isFinite(price) || price <= 0 ||
            !("BUY".equals(side) || "SELL".equals(side)) || ticker == null || ticker.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid symbol, side, price and whole-share quantity.");
        }
        BigDecimal cash = openingBalance;
        long shares = 0;
        for (Order trade : trades.findByUsername(username)) {
            int units = Objects.requireNonNullElse(trade.getQuantity(), 10);
            int signed = "BUY".equalsIgnoreCase(trade.getType()) ? units : -units;
            cash = cash.subtract(BigDecimal.valueOf(Objects.requireNonNullElse(trade.getPrice(), 100d)).multiply(BigDecimal.valueOf(signed)));
            if (ticker.equals(trade.getTicker())) shares += signed;
        }
        for (LimitOrder pending : limits.findByUsernameAndStatusOrderByCreatedAt(username, "PENDING")) {
            if ("BUY".equals(pending.type)) cash = cash.subtract(BigDecimal.valueOf(pending.limitPrice).multiply(BigDecimal.valueOf(pending.quantity)));
            else if (ticker.equals(pending.ticker)) shares -= pending.quantity;
        }
        if ("BUY".equals(side) && cash.compareTo(BigDecimal.valueOf(price).multiply(BigDecimal.valueOf(quantity))) < 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient unreserved cash.");
        if ("SELL".equals(side) && shares < quantity)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient unreserved shares.");
    }

    @Transactional
    public Order market(Order order) {
        lock(Objects.requireNonNullElse(order.getUsername(), ""));
        order.setType(order.getType().toUpperCase(java.util.Locale.ROOT));
        checkAvailable(order.getUsername(), order.getTicker(), order.getType(), order.getQuantity(), order.getPrice());
        return trades.save(order);
    }

    @Transactional
    public LimitOrder submit(String username, Request request) {
        if (request.id() == null || request.ticker() == null || !request.ticker().matches("[A-Z0-9][A-Z0-9.&-]{0,24}"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid order identifier or stock symbol.");
        if (!Double.isFinite(request.limitPrice()) || BigDecimal.valueOf(request.limitPrice()).stripTrailingZeros().scale() > 2)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use a limit price with at most two decimal places.");
        lock(username);
        LimitOrder existing = limits.findById(request.id()).orElse(null);
        if (existing != null) {
            if (existing.username.equals(username) && existing.ticker.equals(request.ticker()) &&
                existing.type.equals(request.type()) && existing.quantity == request.quantity() && existing.limitPrice == request.limitPrice()) return existing;
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order identifier already used.");
        }
        checkAvailable(username, request.ticker(), request.type(), request.quantity(), request.limitPrice());
        LimitOrder order = new LimitOrder();
        order.id = request.id(); order.username = username; order.ticker = request.ticker();
        order.type = request.type(); order.quantity = request.quantity(); order.limitPrice = request.limitPrice();
        order.createdAt = Instant.now(); order.status = "PENDING";
        return limits.save(order);
    }

    @Transactional
    public LimitOrder cancel(String username, UUID id) {
        lock(username);
        LimitOrder order = limits.findById(id).filter(o -> o.username.equals(username))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found."));
        if ("FILLED".equals(order.status)) throw new ResponseStatusException(HttpStatus.CONFLICT, "This order has already filled.");
        order.status = "CANCELLED";
        return order;
    }

    @Transactional
    public void match(String username, UUID id, double price, Instant quoteTime) {
        lock(username);
        LimitOrder order = limits.findById(id).orElse(null);
        Instant now = Instant.now();
        if (order == null || !"PENDING".equals(order.status) || quoteTime.isBefore(order.createdAt) ||
            quoteTime.isBefore(now.minusSeconds(180)) || quoteTime.isAfter(now) || !Double.isFinite(price) || price <= 0) return;
        boolean eligible = "BUY".equals(order.type) ? price <= order.limitPrice : price >= order.limitPrice;
        if (!eligible) return;
        Order fill = trades.save(new Order(order.ticker, order.quantity, price, order.type, order.username));
        order.fillId = fill.getId();
        order.status = "FILLED";
    }
}
