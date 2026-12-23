package com.example.user_service;

import java.time.Instant;
import java.time.Duration;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

@Component
public class LimitMatcher {
    private static final Logger log = LoggerFactory.getLogger(LimitMatcher.class);
    private final RestTemplate quotes;
    private final LimitOrderRepository orders;
    private final PaperExecution execution;

    public LimitMatcher(RestTemplateBuilder builder, @Value("${market.quote-url:http://localhost:8000}") String baseUrl,
                        LimitOrderRepository orders, PaperExecution execution) {
        quotes = builder.rootUri(baseUrl).setConnectTimeout(Duration.ofSeconds(3)).setReadTimeout(Duration.ofSeconds(8)).build();
        this.orders = orders;
        this.execution = execution;
    }

    record Quote(String ticker, double price, long timestamp) {}

    @Scheduled(fixedDelayString = "${market.match-delay-ms:10000}")
    public void poll() {
        var pending = orders.findByStatusOrderByCreatedAt("PENDING").stream().collect(Collectors.groupingBy(o -> o.ticker));
        pending.forEach((ticker, queue) -> {
            try {
                Quote quote = quotes.getForObject("/api/predict/execution-quote/{ticker}", Quote.class, ticker);
                if (quote == null || !ticker.equals(quote.ticker()) || quote.timestamp() <= 0) return;
                for (LimitOrder order : queue) execution.match(order.username, order.id, quote.price(), Instant.ofEpochMilli(quote.timestamp()));
            } catch (RuntimeException error) {
                log.warn("Limit order quote or matching unavailable for {}: {}", ticker, error.getMessage());
            }
        });
    }
}
