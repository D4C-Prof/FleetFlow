package lockin.fleetflow.drivers.client;

import feign.FeignException;
import lockin.fleetflow.drivers.exception.BusinessRuleException;
import lockin.fleetflow.drivers.exception.ExternalServiceException;
import lockin.fleetflow.drivers.exception.ResourceNotFoundException;
import org.springframework.stereotype.Component;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.function.Supplier;

/**
 * Centralized wrapper for Feign calls so upstream HTTP errors translate consistently
 * to Drivers domain exceptions without duplicating try/catch blocks across services.
 */
@Component
public class RemoteServiceCaller {

    public <T> T call(String service, String resourceLabel, Supplier<T> request) {
        try {
            T result = request.get();
            if (result == null) {
                throw new ResourceNotFoundException(resourceLabel + " not found in " + service + " service");
            }
            return result;
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException(resourceLabel + " not found in " + service + " service");
        } catch (FeignException.BadRequest | FeignException.Conflict | FeignException.Forbidden e) {
            throw new BusinessRuleException(service + " rejected request for " + resourceLabel + ": " + e.getMessage());
        } catch (FeignException e) {
            throw new ExternalServiceException(service + " service returned an error (" + e.status() + ")", e);
        } catch (RuntimeException e) {
            throw new ExternalServiceException(service + " service is unavailable", e);
        }
    }

    /** Joins a CompletableFuture and unwraps RuntimeException causes for Spring MVC advice handling. */
    public <T> T joinUnwrapped(CompletableFuture<T> future) {
        try {
            return future.join();
        } catch (CompletionException ex) {
            if (ex.getCause() instanceof RuntimeException runtimeEx) {
                throw runtimeEx;
            }
            throw ex;
        }
    }
}

