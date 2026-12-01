pipeline {
    agent any

    options {
        timestamps()
        timeout(time: 15, unit: 'MINUTES')
        disableConcurrentBuilds()
    }

    environment {
        APP_NAME     = 'card-my-name'
        // Target sesuai host "prod-1" di ~/.ssh/config (root@31.56.56.50:30061)
        PROD_HOST    = '31.56.56.50'
        SSH_PORT     = '30061'
        // Buat Jenkins Credential tipe "SSH Username with private key"
        // dengan username "root" dan isi private key dari ~/.ssh/prod-1-only
        SSH_CRED_ID  = 'prod-1-ssh'
        DEPLOY_DIR   = '/opt/card-my-name'
        SERVICE_NAME = 'card-my-name'
        APP_PORT     = '3000'
    }

    stages {
        stage('Check & Lint') {
            steps {
                sh '''
                    set -euo pipefail
                    cargo check --all-targets --locked
                    if cargo fmt --version >/dev/null 2>&1; then
                        cargo fmt --check
                    fi
                    if cargo clippy --version >/dev/null 2>&1; then
                        cargo clippy --all-targets -- -D warnings
                    fi
                '''
            }
        }

        stage('Test') {
            steps {
                sh 'cargo test --locked'
            }
        }

        stage('Build Release') {
            steps {
                sh 'cargo build --release --locked'
            }
        }

        stage('Deploy to prod-1') {
            when {
                anyOf {
                    branch 'main'
                    branch 'master'
                    expression { !env.BRANCH_NAME }
                }
            }
            steps {
                withCredentials([sshUserPrivateKey(
                    credentialsId: env.SSH_CRED_ID,
                    keyFileVariable: 'SSH_KEY',
                    usernameVariable: 'SSH_USER'
                )]) {
                    sh '''
                        set -euo pipefail
                        SSH_OPTS="-i ${SSH_KEY} -p ${SSH_PORT} -o StrictHostKeyChecking=accept-new -o BatchMode=yes"
                        SCP_OPTS="-i ${SSH_KEY} -P ${SSH_PORT} -o StrictHostKeyChecking=accept-new -o BatchMode=yes"
                        REMOTE="${SSH_USER}@${PROD_HOST}"

                        ssh ${SSH_OPTS} "${REMOTE}" "mkdir -p '${DEPLOY_DIR}/static' '${DEPLOY_DIR}/data'"

                        scp ${SCP_OPTS} "target/release/${APP_NAME}" "${REMOTE}:${DEPLOY_DIR}/${APP_NAME}.new"
                        rsync -az --delete -e "ssh ${SSH_OPTS}" static/ "${REMOTE}:${DEPLOY_DIR}/static/"

                        ssh ${SSH_OPTS} "${REMOTE}" \
                            "DEPLOY_DIR='${DEPLOY_DIR}' APP_NAME='${APP_NAME}' SERVICE_NAME='${SERVICE_NAME}' APP_PORT='${APP_PORT}' bash -s" <<'EOF'
set -euo pipefail
cd "$DEPLOY_DIR"

if [ -f "$APP_NAME" ]; then
    cp -f "$APP_NAME" "${APP_NAME}.bak"
fi
mv -f "${APP_NAME}.new" "$APP_NAME"
chmod +x "$APP_NAME"

systemctl restart "$SERVICE_NAME"

PORT="$APP_PORT"
if [ -f .env ]; then
    ENV_PORT=$(grep -E '^PORT=' .env | tail -n1 | cut -d= -f2- | tr -d "\"' " || true)
    if [ -n "$ENV_PORT" ]; then
        PORT="$ENV_PORT"
    fi
fi

healthy=0
for _ in 1 2 3 4 5; do
    if systemctl is-active --quiet "$SERVICE_NAME" && curl -sf "http://127.0.0.1:${PORT}/api/portfolio" >/dev/null; then
        healthy=1
        break
    fi
    sleep 1
done

if [ "$healthy" -ne 1 ]; then
    echo "Health check failed, rolling back to previous binary..." >&2
    if [ -f "${APP_NAME}.bak" ]; then
        mv -f "${APP_NAME}.bak" "$APP_NAME"
        systemctl restart "$SERVICE_NAME" || true
    fi
    exit 1
fi
EOF
                    '''
                }
            }
        }
    }

    post {
        success {
            echo "Pipeline selesai: ${env.APP_NAME} siap di ${env.PROD_HOST}."
        }
        failure {
            echo "Pipeline gagal di build #${env.BUILD_NUMBER}. Cek console output Jenkins."
        }
    }
}
