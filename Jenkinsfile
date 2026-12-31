// Atelier 5 - Intégration SonarQube dans un pipeline Jenkins
// Projet : FleetFlow (Microservice Backend/Vehicles)
// Pipeline validé : Build #5 (SUCCESS, Quality Gate : OK)

pipeline {
agent any

environment {
    SONAR_TOKEN = credentials('sonar-token')
}

stages {
    stage('GIT') {
        steps {
            git branch: 'main',
                url: 'https://github.com/D4C-Prof/FleetFlow.git'
        }
    }

    stage('Build') {
        steps {
            dir('Backend/Vehicles') {
                sh 'mvn clean compile'
            }
        }
    }

    stage('Tests') {
        steps {
            dir('Backend/Vehicles') {
                sh '''
                    mvn test \
                      -Deureka.client.enabled=false \
                      -Dspring.cloud.discovery.enabled=false \
                      -Dspring.cloud.config.enabled=false
                '''
            }
        }
    }

    stage('SonarQube') {
        steps {
            dir('Backend/Vehicles') {
                withSonarQubeEnv('SonarQube') {
                    sh '''
                        mvn org.sonarsource.scanner.maven:sonar-maven-plugin:sonar \
                          -Dsonar.projectKey=fleetflow-vehicles \
                          -Dsonar.projectName="FleetFlow Vehicles" \
                          -Dsonar.host.url=${SONAR_HOST_URL:-http://localhost:9000} \
                          -Dsonar.token=$SONAR_TOKEN
                    '''
                }
            }
        }
    }

    stage('Quality Gate') {
        steps {
            timeout(time: 5, unit: 'MINUTES') {
                waitForQualityGate abortPipeline: true
            }
        }
    }

    stage('Package') {
        steps {
            dir('Backend/Vehicles') {
                sh 'mvn package -DskipTests'
            }
        }
    }
}
}
