package com.example.gstapp.config;

import feign.RequestInterceptor;
import feign.RequestTemplate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import jakarta.servlet.http.HttpServletRequest;
//@Component
//@Slf4j
//public class FeignAuthInterceptor implements RequestInterceptor {
//
//    @Value("${spring.security.user.name:admin}")
//    private String serviceUsername;
//
//    @Value("${spring.security.user.password:adminpassword}")
//    private String servicePassword;
//
//    @Override
//    public void apply(RequestTemplate template) {
//        ServletRequestAttributes attributes =
//                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
//
//        if (attributes != null) {
//            HttpServletRequest request = attributes.getRequest();
//            String authHeader = request.getHeader("Authorization");
//            if (authHeader != null && authHeader.startsWith("Bearer ")) {
//                log.debug("Forwarding Authorization header to downstream service");
//                template.header("Authorization", authHeader);
//                return;
//            }
//        }
//
//        // Fallback: use Basic Auth for internal service-to-service calls
//        log.debug("No JWT context, using Basic Auth for internal call");
//        String credentials = serviceUsername + ":" + servicePassword;
//        String encoded = java.util.Base64.getEncoder()
//                .encodeToString(credentials.getBytes());
//        template.header("Authorization", "Basic " + encoded);
//    }
//}



@Component
@Slf4j
public class FeignAuthInterceptor implements RequestInterceptor {

    @Override
    public void apply(RequestTemplate template) {
        ServletRequestAttributes attributes =
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();

        if (attributes != null) {
            HttpServletRequest request = attributes.getRequest();
            String authHeader = request.getHeader("Authorization");

            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                log.debug("Forwarding Authorization header to downstream service");
                template.header("Authorization", authHeader);
            } else {
                log.warn("No Authorization header found in request");
            }
        } else {
            log.warn("RequestContextHolder attributes are null");
        }
    }
}