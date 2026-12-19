package dev.vuela.config;

import org.springframework.context.annotation.*;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import java.net.http.HttpClient;
import java.time.Duration;

@Configuration
@EnableCaching
public class HttpConfig {
    @Bean
    java.time.Clock calendar() {
        return java.time.Clock.systemDefaultZone();
    }

    @Bean
    RestClient tmdbClient(RestClient.Builder builder,
                          @Value("${tmdb.connect-timeout}") Duration connectTimeout,
                          @Value("${tmdb.read-timeout}") Duration readTimeout) {
        var http = HttpClient.newBuilder().connectTimeout(connectTimeout).build();
        var factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(readTimeout);
        return builder.baseUrl("https://api.themoviedb.org/3").requestFactory(factory).build();
    }
}
